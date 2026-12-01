// Supabase Edge Function: reads a bill photo with Claude and returns the expense fields.
// Deploy: supabase functions deploy pm-scan-bill
// Secret: supabase secrets set PM_ANTHROPIC_API_KEY=sk-ant-...
import Anthropic from "npm:@anthropic-ai/sdk";
import { zodOutputFormat } from "npm:@anthropic-ai/sdk/helpers/zod";
import { z } from "npm:zod";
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
] as const;

const BillSchema = z.object({
  name: z.string().describe("Tên ngắn gọn bằng tiếng Việt cho khoản chi, ví dụ 'Siêu âm 4D', 'Sữa bầu Enfamama'"),
  amount: z.number().int().describe("Tổng tiền phải trả, đơn vị đồng (VND), số nguyên"),
  date: z.string().nullable().describe("Ngày trên hóa đơn dạng YYYY-MM-DD, null nếu không thấy"),
  category: z.enum(CATEGORIES),
  note: z.string().describe("Ghi chú ngắn: tên cửa hàng/phòng khám, số lượng; chuỗi rỗng nếu không có"),
});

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

  // Only the family may spend API credit: check the caller against allowed_users.
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: allowed, error: authError } = await sb.rpc("pm_is_family");
  if (authError || allowed !== true) return json({ error: "Không có quyền dùng AI đọc bill." }, 403);

  const { image, media_type } = await req.json().catch(() => ({}));
  if (typeof image !== "string" || !image) return json({ error: "Thiếu ảnh bill." }, 400);
  if (image.length > 7_000_000) return json({ error: "Ảnh quá lớn." }, 413);

  // Own secret name so it never clashes with keys other apps in this project use.
  const client = new Anthropic({ apiKey: Deno.env.get("PM_ANTHROPIC_API_KEY") });
  try {
    const response = await client.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      output_config: { effort: "low", format: zodOutputFormat(BillSchema) },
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
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return json({ error: "AI không đọc được bill này." }, 422);
    }
    const bill = response.parsed_output;
    if (!bill.amount && !bill.name) return json({ error: "Ảnh không giống hóa đơn." }, 422);
    return json(bill);
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return json({ error: "Khóa Claude API chưa đúng." }, 500);
    if (e instanceof Anthropic.RateLimitError) return json({ error: "AI đang bận, thử lại sau ít phút." }, 429);
    if (e instanceof Anthropic.APIError) return json({ error: `Lỗi AI (${e.status}).` }, 502);
    return json({ error: "Lỗi không xác định khi đọc bill." }, 500);
  }
});
