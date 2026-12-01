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

App dùng chung project Supabase **Virtual Gallery**. Mọi thứ của Papi Mami đều có tiền tố `pm_` / `pm-` (bảng `pm_expenses`, bucket `pm-photos`, hàm `pm-scan-bill`...), nên không đụng tới bảng, quyền hay ảnh của Virtual Gallery. Người dùng của Virtual Gallery cũng không đọc được gì của Papi Mami: chỉ 2 email trong `pm_allowed_users` mới vào được.

### 1. Tạo bảng
1. Mở project Virtual Gallery trên https://supabase.com → **SQL Editor** → **New query**.
2. Dán toàn bộ file [`supabase/schema.sql`](supabase/schema.sql), **sửa 2 email** ở đầu file thành email của Papi và Mami, rồi bấm **Run**.

### 2. Cho phép đăng nhập từ web Papi Mami
**Authentication → URL Configuration**:
- ⚠️ **Không sửa Site URL** (đó là của Virtual Gallery).
- Ở **Redirect URLs**, bấm **Add URL** và thêm: `https://theforceshift.github.io/papi-mami/`

Đăng nhập bằng link qua email chạy được ngay. Nếu Virtual Gallery đã bật Google ở **Authentication → Providers**, nút "Đăng nhập bằng Google" cũng chạy luôn.

### 3. Gắn Supabase vào GitHub Pages
1. Trong Supabase: **Project Settings → API**, copy **Project URL** và khóa **anon public** (khóa này được phép để công khai; dữ liệu vẫn được khóa bởi quyền ở bước 1).
2. Trong GitHub repo: **Settings → Secrets and variables → Actions → tab Variables → New repository variable**, tạo 2 biến:
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = khóa anon
3. Vào tab **Actions → Deploy to GitHub Pages → Run workflow**. Khoảng 1 phút sau web có màn đăng nhập.

### 4. Bật AI đọc bill (không bắt buộc)
1. Tạo API key ở https://console.anthropic.com (nạp ít tiền, trả theo lượt dùng).
2. Trong Supabase: **Edge Functions → Secrets**, thêm `PM_ANTHROPIC_API_KEY` = khóa vừa tạo.
3. Đưa hàm lên (chạy trong thư mục repo, cần Node):
   ```bash
   npx supabase login
   npx supabase link --project-ref <mã project, phần đầu trong Project URL>
   npx supabase functions deploy pm-scan-bill
   ```
   Hàm `pm-scan-bill` kiểm tra người gọi có nằm trong 2 email được phép không, nên người lạ không dùng được khóa API.

## Chạy trên máy (cho dev)
```bash
npm install
cp .env.example .env.local   # điền URL + anon key nếu muốn dùng Supabase
npm run dev                  # mở http://localhost:5173/papi-mami/
```

## Cấu trúc
- `src/components/` – giao diện: `Journey` (timeline), `ExpenseTab`/`ExpenseForm`, `JournalTab`/`JournalForm`, `Forms` (mốc ảnh, cài đặt), `Login`.
- `src/lib/store.ts` – lớp dữ liệu, tự chọn Supabase hoặc trình duyệt.
- `supabase/schema.sql` – bảng, quyền truy cập, bucket ảnh (tiền tố `pm_`).
- `supabase/functions/pm-scan-bill/` – hàm gọi Claude đọc ảnh bill.
- `.github/workflows/deploy.yml` – tự build và đưa lên GitHub Pages mỗi lần push vào `main`.
