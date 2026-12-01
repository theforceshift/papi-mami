// Supabase Edge Function: reads a bill photo with Claude and returns the expense fields.
// Single file with no local imports, so it can be pasted into the Supabase dashboard editor.
// Deploy: dashboard (Edge Functions → pm-scan-bill → Code) or `supabase functions deploy pm-scan-bill`
// Secret: PM_ANTHROPIC_API_KEY (Edge Functions → Secrets)
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";

const CATEGORIES = [
  "Khám thai",
  "Thuốc & vitamin",
  "Dinh dưỡng",
  "Đồ cho mẹ",
  "Đồ cho bé",
  "Học tiền sản",
  "Sinh nở",
  "Khác",
];

// JSON schema for structured output: the API guarantees the reply matches it.
const BILL_SCHEMA = {
  type: "object",
  properties: {
    name: { type: "string", description: "Tên ngắn gọn bằng tiếng Việt cho khoản chi, ví dụ 'Siêu âm 4D', 'Sữa bầu Enfamama'" },
    amount: { type: "integer", description: "Tổng tiền phải trả, đơn vị đồng (VND), số nguyên" },
    date: { type: ["string", "null"], description: "Ngày trên hóa đơn dạng YYYY-MM-DD, null nếu không thấy" },
    category: { type: "string", enum: CATEGORIES },
    note: { type: "string", description: "Ghi chú ngắn: tên cửa hàng/phòng khám, số lượng; chuỗi rỗng nếu không có" },
  },
  required: ["name", "amount", "date", "category", "note"],
  additionalProperties: false,
};

const SYSTEM = `Bạn đọc ảnh hóa đơn/biên lai của một gia đình đang mang thai ở Việt Nam và trích ra một khoản chi.
- amount là TỔNG tiền cuối cùng phải trả (sau giảm giá, đã gồm VAT), đơn vị VND. Lưu ý "850.000" nghĩa là 850000.
- Chọn category phù hợp nhất: khám/siêu âm/xét nghiệm → "Khám thai"; thuốc, sắt, canxi, DHA → "Thuốc & vitamin"; sữa bầu, thực phẩm → "Dinh dưỡng"; quần áo/đồ dùng cho mẹ → "Đồ cho mẹ"; đồ sơ sinh, bỉm, sữa cho bé → "Đồ cho bé"; lớp học tiền sản → "Học tiền sản"; viện phí sinh, gói sinh → "Sinh nở"; còn lại → "Khác".
- Nếu ảnh không phải hóa đơn hoặc không đọc được, đặt amount = 0 và name = "".`;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    return await handle(req);
  } catch (e) {
    console.error("pm-scan-bill crashed", e);
    return json({ error: `Lỗi máy chủ: ${e instanceof Error ? e.message : String(e)}` }, 500);
  }
});

async function handle(req: Request): Promise<Response> {
  const apiKey = Deno.env.get("PM_ANTHROPIC_API_KEY");
  if (!apiKey) return json({ error: "Chưa có secret PM_ANTHROPIC_API_KEY trong Supabase (Edge Functions → Secrets)." }, 500);

  // Only the family may spend API credit: check the caller against pm_allowed_users.
  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) return json({ error: "Chưa đăng nhập." }, 401);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: allowed, error: authError } = await sb.rpc("pm_is_family");
  if (authError) {
    console.error("pm_is_family failed", authError);
    return json({ error: `Không kiểm tra được tài khoản: ${authError.message}` }, 403);
  }
  if (allowed !== true) return json({ error: "Email này chưa có trong pm_allowed_users nên chưa dùng được AI đọc bill." }, 403);

  const { image, media_type } = await req.json().catch(() => ({}));
  if (typeof image !== "string" || !image) return json({ error: "Thiếu ảnh bill." }, 400);
  if (image.length > 7_000_000) return json({ error: "Ảnh quá lớn." }, 413);

  const client = new Anthropic({ apiKey });
  try {
    const response = await client.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      output_config: { effort: "low", format: { type: "json_schema", schema: BILL_SCHEMA } },
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: media_type ?? "image/jpeg", data: image } },
            { type: "text", text: "Trích khoản chi từ hóa đơn này." },
          ],
        },
      ],
    } as Anthropic.MessageCreateParamsNonStreaming);
    if (response.stop_reason === "refusal") return json({ error: "AI không đọc được bill này." }, 422);
    const text = response.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") return json({ error: "AI không trả về kết quả." }, 502);
    const bill = JSON.parse(text.text);
    if (!bill.amount && !bill.name) return json({ error: "Ảnh không giống hóa đơn." }, 422);
    return json(bill);
  } catch (e) {
    console.error("Claude API error", e);
    if (e instanceof Anthropic.AuthenticationError) return json({ error: "Khóa Claude API chưa đúng (PM_ANTHROPIC_API_KEY)." }, 500);
    if (e instanceof Anthropic.PermissionDeniedError) return json({ error: "Khóa Claude API không có quyền dùng model này." }, 500);
    if (e instanceof Anthropic.RateLimitError) return json({ error: "AI đang bận, thử lại sau ít phút." }, 429);
    if (e instanceof Anthropic.APIError) return json({ error: `Lỗi AI (${e.status}): ${e.message}` }, 502);
    throw e;
  }
}
