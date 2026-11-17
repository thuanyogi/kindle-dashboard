export interface NotionTask {
  id: string;
  title: string;
  status: string;
  dueDate: string | null;
  priority?: string;
  tag?: string;
  isDone?: boolean;
}

export class NotionTasksError extends Error {
  constructor(message = "Không tải được công việc từ Notion. Vui lòng thử lại sau.") {
    super(message);
    this.name = "NotionTasksError";
  }
}

interface NotionRow {
  id: string;
  properties?: {
    "Task name"?: { title?: { plain_text: string }[] };
    Status?: { status?: { name?: string } };
    "Due Date"?: { date?: { start?: string } };
    Priority?: { select?: { name?: string } };
  };
}

export async function fetchNotionTasks(
  apiKey?: string,
  databaseId?: string,
  filterMode = "today_next",
  limit = 6
): Promise<NotionTask[]> {
  const token = apiKey || process.env.NOTION_API_KEY;
  const dbId = databaseId || process.env.NOTION_DATABASE_ID || "4537cb6a-2c98-4999-9137-9be0f221306a";

  if (!token) {
    throw new NotionTasksError("Chưa kết nối Notion: thiếu cấu hình truy cập công việc.");
  }

  try {
    const parsed: NotionTask[] = [];
    let cursor: string | undefined;
    const seenCursors = new Set<string>();
    // Read every page before filtering so today/Next matches take precedence
    // over backfill entries, even when completed tasks occupy earlier pages.
    do {
      const res = await fetch(`https://api.notion.com/v1/databases/${encodeURIComponent(dbId)}/query`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Notion-Version": "2022-06-28",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          page_size: 100,
          filter: { property: "Status", status: { does_not_equal: "Done" } },
          ...(cursor ? { start_cursor: cursor } : {}),
          sorts: [{ property: "Due Date", direction: "ascending" }]
        }),
        cache: "no-store"
      });
      if (!res.ok) throw new NotionTasksError();
      const data = await res.json();
      if (!Array.isArray(data.results) || typeof data.has_more !== "boolean") {
        throw new NotionTasksError();
      }
      parsed.push(...data.results.map((row: NotionRow): NotionTask => {
        const props = row.properties || {};
        const title = (props["Task name"]?.title || []).map(t => t.plain_text).join("") || "Không tên";
        const status = props.Status?.status?.name || "Inbox";
        return {
          id: row.id,
          title,
          status,
          dueDate: props["Due Date"]?.date?.start || null,
          priority: props.Priority?.select?.name,
          tag: status === "Doing" ? "Đang làm" : status === "Next" ? "Ưu tiên" : status,
          isDone: status === "Done"
        };
      }));
      cursor = undefined;
      if (data.has_more) {
        if (typeof data.next_cursor !== "string" || !data.next_cursor || seenCursors.has(data.next_cursor)) {
          throw new NotionTasksError();
        }
        const nextCursor: string = data.next_cursor;
        seenCursors.add(nextCursor);
        cursor = nextCursor;
      }
    } while (cursor);
    return filterTasks(parsed, filterMode, limit);
  } catch {
    // Never expose API bodies, tokens, or partial results as successful tasks.
    throw new NotionTasksError();
  }
}

function filterTasks(tasks: NotionTask[], filterMode: string, limit: number): NotionTask[] {
  let list = tasks.filter(t => !t.isDone);

  if (filterMode === "doing_only") {
    list = list.filter(t => t.status === "Doing");
  } else if (filterMode === "today_next") {
    const todayStr = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    list = list.filter(t => {
      if (t.status === "Doing" || t.status === "Next") return true;
      if (t.dueDate && t.dueDate.startsWith(todayStr)) return true;
      return false;
    });
    // If list is too short, backfill with remaining active tasks
    if (list.length < limit) {
      const remaining = tasks.filter(t => !t.isDone && !list.some(l => l.id === t.id));
      list = [...list, ...remaining];
    }
  } else if (filterMode === "high_priority") {
    list = list.filter(t => t.priority === "High");
  }

  return list.slice(0, limit);
}
