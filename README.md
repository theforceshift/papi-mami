# Papi Mami

App nhỏ để hai vợ chồng theo dõi thai kỳ: **sổ chi tiêu** (chụp bill để AI tự điền) và **nhật ký của Mami** (tâm trạng, dấu hiệu cơ thể, ảnh). Trên cùng là timeline 40 tuần, có ghim các mốc bằng ảnh.

Link: https://theforceshift.github.io/papi-mami/

## Hai chế độ

| | Dùng thử (mặc định) | Đầy đủ (bật Supabase) |
|---|---|---|
| Lưu dữ liệu | Chỉ trong trình duyệt đang dùng | Trên Supabase, 2 điện thoại thấy chung |
| Đăng nhập | Không cần | Google hoặc link qua email, chỉ 2 email được phép |
| Ảnh | Lưu trong trình duyệt (dễ đầy) | Supabase Storage, bucket riêng tư |
| AI đọc bill | Không có | Có (Claude) |

Repo này để public cũng được vì **chỉ chứa code**. Dữ liệu và ảnh nằm trong Supabase, được khóa bằng Row Level Security.

## Bật chế độ đầy đủ (khoảng 15 phút)

### 1. Tạo project Supabase
1. Vào https://supabase.com, đăng nhập bằng GitHub, bấm **New project** (gói Free là đủ). Chọn region Singapore cho nhanh.
2. Vào **SQL Editor** → **New query**, dán toàn bộ nội dung file [`supabase/schema.sql`](supabase/schema.sql).
3. **Sửa 2 email** ở đầu file thành email của Papi và Mami, rồi bấm **Run**.

### 2. Cấu hình đăng nhập
1. **Authentication → URL Configuration**:
   - Site URL: `https://theforceshift.github.io/papi-mami/`
   - Redirect URLs: thêm `https://theforceshift.github.io/papi-mami/` và `http://localhost:5173/papi-mami/`
2. Đăng nhập bằng link email chạy được ngay. Muốn thêm nút Google thì bật ở **Authentication → Providers → Google** (cần tạo OAuth client trên Google Cloud, làm theo hướng dẫn ngay trong trang đó).

### 3. Gắn Supabase vào GitHub Pages
1. Trong Supabase: **Project Settings → API**, copy **Project URL** và khóa **anon public**. Khóa anon được phép để công khai; dữ liệu vẫn được bảo vệ bởi RLS ở bước 1.
2. Trong GitHub repo: **Settings → Secrets and variables → Actions → tab Variables → New repository variable**, tạo 2 biến:
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = khóa anon
3. Vào tab **Actions → Deploy to GitHub Pages → Run workflow**. Khoảng 1 phút sau web có màn đăng nhập.

### 4. Bật AI đọc bill (không bắt buộc)
1. Tạo API key ở https://console.anthropic.com (nạp ít tiền, trả theo lượt dùng).
2. Cài Supabase CLI rồi chạy trong thư mục repo:
   ```bash
   npx supabase login
   npx supabase link --project-ref <mã project, trong URL của Supabase>
   npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
   npx supabase functions deploy scan-bill
   ```
   Hàm `scan-bill` kiểm tra người gọi có nằm trong 2 email được phép không, nên người lạ không dùng được khóa API của bạn.

## Chạy trên máy (cho dev)
```bash
npm install
cp .env.example .env.local   # điền URL + anon key nếu muốn dùng Supabase
npm run dev                  # mở http://localhost:5173/papi-mami/
```

## Cấu trúc
- `src/components/` – giao diện: `Journey` (timeline), `ExpenseTab`/`ExpenseForm`, `JournalTab`/`JournalForm`, `Forms` (mốc ảnh, cài đặt), `Login`.
- `src/lib/store.ts` – lớp dữ liệu, tự chọn Supabase hoặc trình duyệt.
- `supabase/schema.sql` – bảng, quyền truy cập, bucket ảnh.
- `supabase/functions/scan-bill/` – hàm gọi Claude đọc ảnh bill.
- `.github/workflows/deploy.yml` – tự build và đưa lên GitHub Pages mỗi lần push vào `main`.
