export interface NotionTask {
  id: string;
  title: string;
  status: string;
  dueDate: string | null;
  priority?: string;
  tag?: string;
  isDone?: boolean;
}

const FALLBACK_TASKS: NotionTask[] = [
  { id: "1", title: "Hoàn thiện hệ thống BBS", status: "Doing", dueDate: "Hôm nay", tag: "Đang làm" },
  { id: "2", title: "Hoàn thiện Javisbot mọi tính năng", status: "Next", dueDate: "Hôm nay", tag: "Next" },
  { id: "3", title: "Setup quảng cáo cho dịch vụ", status: "Inbox", dueDate: "18/11", tag: "Kế hoạch" },
  { id: "4", title: "Public mời sử dụng", status: "Inbox", dueDate: "22/11", tag: "Sắp tới" },
  { id: "5", title: "Test sử dụng và onboard", status: "Inbox", dueDate: "22/11", tag: "Sắp tới" },
  { id: "6", title: "Hoàn thiện trolyzeplao.io.vn", status: "Doing", dueDate: "22/11", tag: "Đang làm" }
];

export async function fetchNotionTasks(
  apiKey?: string,
  databaseId = "4537cb6a-2c98-4999-9137-9be0f221306a",
  filterMode = "today_next",
  limit = 6
): Promise<NotionTask[]> {
  const token = apiKey || process.env.NOTION_API_KEY;
  const dbId = databaseId || process.env.NOTION_DATABASE_ID || "4537cb6a-2c98-4999-9137-9be0f221306a";

  if (!token) {
    return filterTasks(FALLBACK_TASKS, filterMode, limit);
  }

  try {
    const res = await fetch(`https://api.notion.com/v1/databases/${dbId}/query`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Notion-Version": "2022-06-28",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        page_size: 25,
        sorts: [
          { property: "Due Date", direction: "ascending" }
        ]
      }),
      next: { revalidate: 60 }
    });

    if (!res.ok) {
      console.warn("Notion API query returned status:", res.status);
      return filterTasks(FALLBACK_TASKS, filterMode, limit);
    }

    const data = await res.json();
    const rows = data.results || [];
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const parsed: NotionTask[] = rows.map((r: any) => {
      const props = r.properties || {};
      const title = (props["Task name"]?.title || []).map((t: any) => t.plain_text).join("") || "Không tên";
      const status = props["Status"]?.status?.name || "Inbox";
      const dueRaw = props["Due Date"]?.date?.start;
      const priority = props["Priority"]?.select?.name;
      
      let tag = status;
      if (status === "Doing") tag = "Đang làm";
      else if (status === "Next") tag = "Ưu tiên";

      return {
        id: r.id,
        title,
        status,
        dueDate: dueRaw || null,
        priority,
        tag,
        isDone: status === "Done"
      };
    });

    return filterTasks(parsed, filterMode, limit);
  } catch (err) {
    console.error("fetchNotionTasks error:", err);
    return filterTasks(FALLBACK_TASKS, filterMode, limit);
  }
}

function filterTasks(tasks: NotionTask[], filterMode: string, limit: number): NotionTask[] {
  let list = tasks.filter(t => !t.isDone);

  if (filterMode === "doing_only") {
    list = list.filter(t => t.status === "Doing");
  } else if (filterMode === "today_next") {
    const todayStr = new Date().toISOString().split("T")[0];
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
