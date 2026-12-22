# Design Marketplace

## 1. Giới thiệu đề tài

Design Marketplace là hệ thống thương mại điện tử chuyên phục vụ mua bán các mẫu thiết kế đồ họa. Hệ thống hỗ trợ:

- Khách hàng xem và tìm kiếm sản phẩm, thêm vào giỏ hàng, thanh toán thử và theo dõi đơn hàng.
- Nhân viên gửi sản phẩm, chỉnh sửa sản phẩm do mình quản lý, xử lý đơn hàng và phản hồi đánh giá.
- Quản trị viên duyệt/từ chối sản phẩm, quản lý người dùng, đơn hàng và báo cáo thống kê.
- Xác thực người dùng bằng JWT và phân quyền theo vai trò `CUSTOMER`, `EMPLOYEE` và `ADMIN`.

## 2. Công nghệ sử dụng

### Backend
- Java 21
- Spring Boot 4.2.0
- Spring Data JPA
- Spring Security
- JWT (JJWT)
- MySQL Connector/J
- Maven

### Frontend
- React 19
- TypeScript
- Vite
- React Router
- TanStack Query
- Axios
- Tailwind CSS

## 3. Yêu cầu môi trường

- JDK 21
- Maven (hoặc dùng Maven Wrapper đi kèm `mvnw.cmd`)
- Node.js 20.19 trở lên và npm
- MySQL 8 trở lên
- Git
- MySQL Workbench hoặc MySQL CLI

Kiểm tra môi trường:

```powershell
java -version
node -v
npm -v
mysql --version
```

## 4. Hướng dẫn import database MySQL

File dump MySQL của dự án nằm ngoài thư mục repo:

```text
d:\docs_homework\design-market\database\Dump20261220.sql
```

Mở MySQL Workbench hoặc MySQL CLI, sau đó import file dump:

```powershell
mysql -u root -p < d:\docs_homework\design-market\database\Dump20261220.sql
```

Dump tự tạo và sử dụng database `railway`. Nếu muốn đổi sang tên database khác, có thể tạo database `design_marketplace` rồi thay hai dòng đầu trong bản sao của dump:

```sql
CREATE DATABASE IF NOT EXISTS `design_marketplace`;
USE `design_marketplace`;
```

Sau đó import bản sao đã chỉnh tên database.

Các migration thủ công trong repo đã được tích hợp trong `Dump20261220.sql`, gồm hồ sơ tài khoản và đánh giá. Nếu import một database mới hơn, có thể chạy thêm:

```sql
SOURCE backend/src/main/resources/db/manual/2026-11-27-account-profile.sql;
SOURCE backend/src/main/resources/db/manual/2026-12-15-reviews.sql;
```

## 5. Cấu hình kết nối database

Trong thư mục `backend`, sao chép file mẫu:

```powershell
Copy-Item .env.example .env
```

Cấu hình `backend/.env` cho database local tên `design_marketplace`:

```properties
DB_URL=jdbc:mysql://localhost:3306/design_marketplace
DB_USERNAME=root
DB_PASSWORD=mat_khau_mysql
JWT_SECRET=thay-bang-chuoi-ngau-nhien-it-nhat-32-ky-tu
```

Các tham số:

| Tham số | Mô tả |
|---|---|
| `DB_URL` | JDBC URL trỏ tới database MySQL |
| `DB_USERNAME` | Tài khoản MySQL |
| `DB_PASSWORD` | Mật khẩu MySQL |
| `JWT_SECRET` | Chuỗi bí mật dùng để ký token JWT |

Khi dùng MySQL Railway/MySQL hosting, thay `DB_URL`, `DB_USERNAME` và `DB_PASSWORD` bằng thông tin được cấp. Ví dụ cho Railway:

```properties
DB_URL=jdbc:mysql://HOST:PORT/railway?sslMode=REQUIRED
DB_USERNAME=root
DB_PASSWORD=mat_khau_mysql
```

Không commit file `.env` hoặc thông tin mật khẩu lên Git.

Trong `frontend/.env`, cấu hình địa chỉ backend:

```properties
VITE_API_BASE_URL=http://localhost:8080/api
```

## 6. Chạy Backend

```powershell
cd backend
.\run-backend.cmd
```

Hoặc chạy trực tiếp bằng Maven:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Backend mặc định chạy tại `http://localhost:8080`.

## 7. Chạy Frontend

Cài dependency lần đầu:

```powershell
cd frontend
npm install
```

Chạy development server:

```powershell
npm run dev
```

Frontend mặc định chạy tại `http://localhost:5173`.

Build production:

```powershell
npm run build
npm run preview
```



## 8. Đường dẫn triển khai Railway

- Website: https://design-marketplace-production.up.railway.app/
