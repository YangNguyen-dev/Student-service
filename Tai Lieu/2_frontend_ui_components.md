# Phần 2: Frontend — UI/UX, Component, Hình ảnh & Cách chỉnh sửa

## Mục lục
1. [Kiến trúc Frontend tổng quan](#1-kiến-trúc-frontend-tổng-quan)
2. [Hệ thống Routing & phân quyền](#2-hệ-thống-routing--phân-quyền)
3. [Quản lý State](#3-quản-lý-state)
4. [Hình ảnh & Avatar load như nào](#4-hình-ảnh--avatar-load-như-nào)
5. [UI/UX được chia như nào](#5-uiux-được-chia-như-nào)
6. [Component gọi đối tượng ra sao](#6-component-gọi-đối-tượng-ra-sao)
7. [Cách chỉnh sửa từng đối tượng](#7-cách-chỉnh-sửa-từng-đối-tượng)

---

## 1. Kiến trúc Frontend tổng quan

```mermaid
graph TD
    subgraph "React Application"
        A["main.jsx<br/>(Entry Point)"] --> B["ThemeProvider<br/>(MUI Theme + Dark/Light)"]
        B --> C["AuthProvider<br/>(JWT + User State)"]
        C --> D["BrowserRouter"]
        D --> E["App.jsx<br/>(Routes)"]
    end
    
    subgraph "Routing"
        E --> F["PublicRoute<br/>(Login, Register, Home)"]
        E --> G["ProtectedRoute<br/>(Requires JWT)"]
        G --> H["MainLayout<br/>(AppBar + Sidebar + Outlet)"]
        H --> I["Page Components<br/>(Dashboard, Admin/*, Student/*, Teacher/*)"]
    end
    
    subgraph "Data Flow"
        I --> J["Service Layer<br/>(api.js, adminService.js, ...)"]
        J --> K["Axios Instance<br/>(+ JWT Interceptor)"]
        K --> L["Backend API<br/>(/api/*)"]
    end
```

### Technology Stack

| Thành phần | Công nghệ | Mục đích |
|------------|-----------|----------|
| UI Framework | React 18 | Component-based UI |
| UI Library | Material UI (MUI) | Thiết kế nhanh, responsive |
| Routing | React Router v6 | SPA navigation |
| HTTP Client | Axios | Gọi API, interceptors |
| State Management | React Context + useState | Auth state, theme |
| Build Tool | Vite | Dev server, HMR |
| Styling | MUI `sx` prop + CSS | Inline-styles + global CSS |

### Cấu trúc thư mục Frontend

```
frontend/src/
├── main.jsx              ← Entry point: Providers + Router
├── App.jsx               ← Route definitions (lazy loading)
├── index.css             ← Global CSS (animations, gradients)
├── constants.js          ← Hằng số chung (ROLES, DAYS, GRADES, ...)
│
├── context/
│   ├── AuthContext.jsx   ← JWT + user state (login/logout/register)
│   └── ThemeContext.jsx  ← Dark/light mode (MUI + localStorage)
│
├── hooks/
│   └── useDebounce.js    ← Custom hook debounce (tìm kiếm)
│
├── components/
│   └── MainLayout.jsx    ← Layout chính (Top Bar + navigation + Outlet)
│
├── pages/
│   ├── HomePage.jsx      ← Trang landing (chưa đăng nhập)
│   ├── LoginPage.jsx     ← Trang đăng nhập
│   ├── RegisterPage.jsx  ← Trang đăng ký
│   ├── DashboardPage.jsx ← Trang tổng quan (sau đăng nhập)
│   ├── admin/            ← 7 trang Admin management
│   ├── student/          ← 3 trang Student
│   └── teacher/          ← 6 trang Teacher
│
├── services/
│   ├── api.js            ← Axios instance + interceptors
│   ├── authService.js    ← API login/register
│   ├── adminService.js   ← API admin/*
│   ├── studentService.js ← API students/*
│   └── teacherService.js ← API teacher/*
│
└── theme/
    └── theme.js          ← MUI theme config (dark/light)
```

---

## 2. Hệ thống Routing & phân quyền

### Route Map ([App.jsx](file:///d:/DACN/Student_service/frontend/src/App.jsx))

```mermaid
graph TD
    subgraph "Public Routes (không cần đăng nhập)"
        A["/"] --> A1["HomePage"]
        B["/login"] --> B1["LoginPage"]
        C["/register"] --> C1["RegisterPage"]
    end
    
    subgraph "Protected Routes (yêu cầu JWT)"
        D["/dashboard"] --> D1["DashboardPage"]
        
        subgraph "Admin Routes"
            E1["/admin/users"] --> E2["UserManagement"]
            E3["/admin/students"] --> E4["StudentManagement"]
            E5["/admin/teachers"] --> E6["TeacherManagement"]
            E7["/admin/classrooms"] --> E8["ClassroomManagement"]
            E9["/admin/subjects"] --> E10["SubjectManagement"]
            E11["/admin/schedules"] --> E12["ScheduleManagement"]
            E13["/admin/statistics"] --> E14["AdminStatistics"]
        end
        
        subgraph "Student Routes"
            F1["/student/profile"] --> F2["StudentProfile"]
            F3["/student/grades"] --> F4["StudentGrades"]
            F5["/student/schedule"] --> F6["StudentSchedule"]
        end
        
        subgraph "Teacher Routes"
            G1["/teacher/profile"] --> G2["TeacherProfile"]
            G3["/teacher/homeroom"] --> G4["TeacherHomeroom"]
            G5["/teacher/teaching"] --> G6["TeacherTeaching"]
            G7["/teacher/schedule"] --> G8["TeacherSchedule"]
            G9["/teacher/statistics"] --> G10["TeacherStatistics"]
        end
    end
    
    H["/* (catch-all)"] --> H1["Navigate to /"]
```

### Cơ chế bảo vệ Route

```jsx
// Route yêu cầu đăng nhập — chuyển về /login nếu chưa xác thực
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();  // ← Đọc từ AuthContext
  if (loading) return LoadingFallback;             // ← Đang khôi phục state
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

// Route công khai — chuyển về /dashboard nếu đã đăng nhập
function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
}
```

**Luồng routing hoàn chỉnh:**

```
User mở /student/grades
   ↓
App.jsx → <ProtectedRoute>
   ↓
useAuth() → Kiểm tra localStorage có token không?
  ├── Có token → isAuthenticated = true → Render MainLayout
  │   ↓
  │   MainLayout → <Outlet /> → StudentGrades component
  │
  └── Không có token → isAuthenticated = false → Navigate to /login
```

### Lazy Loading

Tất cả page components đều được **lazy load** bằng `React.lazy()`:

```jsx
const StudentGrades = lazy(() => import('./pages/student/StudentGrades'));
```

→ Khi user truy cập `/student/grades`, React mới tải bundle JavaScript cho `StudentGrades`. Trong khi tải, hiển thị `LoadingFallback` (CircularProgress xoay).

---

## 3. Quản lý State

### 3.1. AuthContext ([AuthContext.jsx](file:///d:/DACN/Student_service/frontend/src/context/AuthContext.jsx))

```mermaid
graph TD
    subgraph "AuthContext State"
        A["user: {username, fullName, role, avatarUrl}"]
        B["token: 'eyJhbGci...'"]
        C["loading: true/false"]
    end
    
    subgraph "Methods"
        D["login(username, password)"]
        E["register(username, password, email, role, fullName)"]
        F["logout()"]
        G["updateAvatar(avatarUrl)"]
    end
    
    subgraph "Persistence"
        H["localStorage: 'token'"]
        I["localStorage: 'refreshToken'"]
        J["localStorage: 'user'"]
    end
    
    D --> H
    D --> I
    D --> J
    F --> |"removeItem"| H
    F --> |"removeItem"| I
    F --> |"removeItem"| J
```

**Luồng Login hoàn chỉnh (Frontend):**

```
User nhấn "Đăng Nhập" trên LoginPage
   ↓
LoginPage: handleSubmit(e)
   ↓
const userData = await login(username, password)  ← AuthContext.login()
   ↓
authService.login(username, password)             ← Gọi API
   ↓
api.post('/login', {username, password})          ← Axios
   ↓
Backend trả về: {code: 1000, data: {token, refreshToken, username, fullName, role, avatarUrl}}
   ↓
Destructure: { token: jwt, refreshToken: refresh, fullName, username: name, role, avatarUrl }
   ↓
localStorage.setItem('token', jwt)                ← Lưu token
localStorage.setItem('refreshToken', refresh)     ← Lưu refresh token
localStorage.setItem('user', JSON.stringify(userData))  ← Lưu user info
   ↓
setToken(jwt) → setUser(userData)                 ← Cập nhật React state
   ↓
navigate('/dashboard', { replace: true })         ← Chuyển trang
   ↓
App.jsx: PublicRoute kiểm tra isAuthenticated = true
   → Redirect đến /dashboard
```

**Khôi phục state khi reload trang:**

```jsx
useEffect(() => {
  const savedToken = localStorage.getItem('token');
  const savedUser = localStorage.getItem('user');
  if (savedToken && savedUser) {
    setToken(savedToken);                    // ← Khôi phục token
    setUser(JSON.parse(savedUser));          // ← Khôi phục user info
  }
  setLoading(false);                         // ← Dừng loading spinner
}, []);
```

### 3.2. ThemeContext ([ThemeContext.jsx](file:///d:/DACN/Student_service/frontend/src/context/ThemeContext.jsx))

```
User nhấn icon mặt trời/mặt trăng
   ↓
toggleTheme() được gọi
   ↓
document.body.classList.add('theme-transitioning')  ← CSS transition class
   ↓
setMode(prev => prev === 'light' ? 'dark' : 'light')
   ↓
useEffect: localStorage.setItem('themeMode', mode)  ← Persist
   ↓
useEffect: document.body.setAttribute('data-theme', mode)
   ↓
const theme = useMemo(() => getTheme(mode), [mode])  ← Tạo MUI theme mới
   ↓
MuiThemeProvider re-render với theme mới
   ↓
setTimeout 500ms → body.classList.remove('theme-transitioning')
```

### 3.3. State cục bộ trong Component

Mỗi page component quản lý state riêng bằng `useState`:

```jsx
// Ví dụ StudentManagement.jsx
const [students, setStudents] = useState([]);      // Dữ liệu chính
const [classrooms, setClassrooms] = useState([]);  // Dữ liệu phụ
const [loading, setLoading] = useState(true);      // Trạng thái loading
const [error, setError] = useState('');             // Thông báo lỗi
const [search, setSearch] = useState('');           // Tìm kiếm
const [page, setPage] = useState(0);               // Phân trang
const [assignDialog, setAssignDialog] = useState({ open: false, student: null }); // Modal state
```

---

## 4. Hình ảnh & Avatar load như nào

### 4.1. Avatar User

#### Upload Avatar

```mermaid
sequenceDiagram
    participant User as User
    participant FE as StudentProfile/TeacherProfile
    participant API as Axios
    participant BE as AvatarController
    participant FS as File System

    User->>FE: Chọn file ảnh (input type="file")
    FE->>FE: Tạo FormData + append file
    FE->>API: POST /api/avatar/upload (multipart/form-data)
    API->>BE: MultipartFile
    BE->>FS: Lưu file → uploads/avatars/avatar_5_a1b2c3d4.png
    BE->>BE: user.setAvatarUrl("/avatar/avatar_5_a1b2c3d4.png")
    BE-->>FE: {avatarUrl: "/avatar/avatar_5_a1b2c3d4.png"}
    FE->>FE: updateAvatar(avatarUrl) → AuthContext
    FE->>FE: Re-render với avatar mới
```

#### Hiển thị Avatar

```jsx
// MainLayout.jsx - Tạo URL avatar
const avatarSrc = user?.avatarUrl ? `/api${user.avatarUrl}` : undefined;
// Kết quả: "/api/avatar/avatar_5_a1b2c3d4.png"

// Vite proxy → chuyển /api/* → localhost:8080/*
// → GET http://localhost:8080/avatar/avatar_5_a1b2c3d4.png
// → AvatarController.getAvatar() → serve file tĩnh từ uploads/avatars/

// MUI Avatar với fallback nếu không có ảnh
<Avatar src={avatarSrc}>
  {!avatarSrc && ((user?.fullName || user?.username)?.charAt(0)?.toUpperCase() || 'U')}
</Avatar>
// Nếu không có avatar → hiển thị chữ cái đầu (VD: "N" cho "Nguyễn Văn A")
```

**Luồng load ảnh chi tiết:**
```
1. MUI Avatar nhận src="/api/avatar/avatar_5_a1b2c3d4.png"
   ↓
2. Browser gửi GET /api/avatar/avatar_5_a1b2c3d4.png
   ↓
3. Vite dev proxy → chuyển đến Backend localhost:8080
   ↓
4. SecurityConfig: /avatar/** → permitAll() (không cần JWT)
   ↓
5. AvatarController.getAvatar("avatar_5_a1b2c3d4.png")
   ↓
6. Đọc file từ uploads/avatars/avatar_5_a1b2c3d4.png
   ↓
7. Xác định Content-Type: image/png
   ↓
8. Trả về ResponseEntity<Resource> + Cache-Control: max-age=86400
   ↓
9. Browser hiển thị ảnh, cache 24 giờ
```

### 4.2. Ảnh hiển thị khác

Dự án **không sử dụng ảnh tĩnh** ngoài avatar. Các icon/hình ảnh trang trí đều sử dụng:
- **MUI Icons** (`@mui/icons-material`) — Icon vector SVG
- **CSS Gradients** — Background gradient thay cho hình nền
- **CSS Animations** — Hiệu ứng `@keyframes` cho orbs, sparkles
- **Emoji** — 🏆 ⭐ 👍 📝 📚 cho các biểu tượng xếp loại

---

## 5. UI/UX được chia như nào

### 5.1. Layout tổng thể

```mermaid
graph TD
    subgraph "Trang Public (không layout)"
        A["HomePage - Landing page full screen"]
        B["LoginPage - Centered card"]
        C["RegisterPage - Centered card"]
    end
    
    subgraph "Trang Protected (dùng MainLayout)"
        D["MainLayout"]
        D --> D1["AppBar (Fixed Top)"]
        D --> D2["Mobile Drawer (Right)"]
        D --> D3["Main Content (Outlet)"]
        
        D1 --> D1a["Logo (QLHT)"]
        D1 --> D1b["Nav Buttons (Desktop)"]
        D1 --> D1c["Theme Toggle"]
        D1 --> D1d["User Avatar + Name"]
        D1 --> D1e["Logout Button"]
        D1 --> D1f["Hamburger (Mobile)"]
    end
```

### 5.2. MainLayout chi tiết ([MainLayout.jsx](file:///d:/DACN/Student_service/frontend/src/components/MainLayout.jsx))

```
┌──────────────────────────────────────────────────────────────┐
│  AppBar (height: 64px, fixed, glassmorphism backdrop blur)   │
│  ┌──────┬─────────────────────────────┬──┬────────┬──┐       │
│  │ Logo │ Nav Items (desktop only)     │🌓│ Avatar │🚪│       │
│  │ QLHT │ [Tổng quan][Học sinh][GV]...│  │ Name   │  │       │
│  └──────┴─────────────────────────────┴──┴────────┴──┘       │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Main Content Area (padding: 24px)                           │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  <Outlet /> ← Page component hiển thị ở đây          │    │
│  │                                                       │    │
│  │  VD: StudentGrades, ClassroomManagement ...          │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

**Navigation thay đổi theo vai trò:**

| Vai trò | Menu items | Màu chủ đạo |
|---------|-----------|-------------|
| **ADMIN** | Tổng quan, Người dùng, Học sinh, Giáo viên, Lớp học, Môn học, TKB, Thống kê | `#FF6584` (Hồng) |
| **TEACHER** | Tổng quan, Hồ sơ cá nhân, Lớp chủ nhiệm, Lớp dạy học, Lịch dạy, Thống kê | `#10B981` (Xanh lá) |
| **STUDENT** | Tổng quan, Hồ sơ cá nhân, Bảng điểm, Thời khóa biểu | `#6C63FF` (Tím) |

Cấu hình nằm trong [MainLayout.jsx](file:///d:/DACN/Student_service/frontend/src/components/MainLayout.jsx#L20-L51):

```javascript
const ROLE_CONFIG = {
  ADMIN:   { label: 'Admin',     color: '#FF6584', gradient: 'linear-gradient(135deg, #FF6584, #FF8FA3)' },
  TEACHER: { label: 'Giáo viên', color: '#10B981', gradient: 'linear-gradient(135deg, #10B981, #34D399)' },
  STUDENT: { label: 'Học sinh',  color: '#6C63FF', gradient: 'linear-gradient(135deg, #6C63FF, #9D97FF)' },
};

const NAV_ITEMS = {
  ADMIN: [
    { label: 'Tổng quan', icon: <DashboardRounded />, path: '/dashboard' },
    { label: 'Người dùng', icon: <PeopleRounded />, path: '/admin/users' },
    // ... 6 item nữa
  ],
  // tương tự cho TEACHER, STUDENT
};
```

### 5.3. Mẫu trang quản lý (Admin)

Tất cả trang Admin management đều theo **cùng 1 pattern**:

```
┌─────────────────────────────────────────────────────┐
│  Header Section                                      │
│  ┌────┐  Quản lý Học sinh                           │
│  │ 🎓 │  42 học sinh • Quản lý và phân lớp          │  ← Avatar + Title
│  └────┘                                              │
│                                 [🔍 Tìm kiếm...] [↻] │  ← Search + Refresh
├─────────────────────────────────────────────────────┤
│  Card (Table)                                        │
│  ┌────────┬──────────┬──────────┬──────┬──────────┐  │
│  │ Mã HS  │ Họ và Tên│ Ngày sinh│ Lớp  │ Thao tác │  │
│  ├────────┼──────────┼──────────┼──────┼──────────┤  │
│  │ STU5   │ 🔵NVA    │ 01/01/06 │🟢10A1│ 🔗 ✂️    │  │
│  │ STU6   │ 🔵TTB    │ 15/03/06 │⚫Chưa │ 🔗       │  │
│  ├────────┴──────────┴──────────┴──────┴──────────┤  │
│  │  ◀ 1-25 / 42 ▶                                 │  │  ← Pagination
│  └────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘

┌─── Dialog (Modal) ────────────────────────────────┐
│  Gán học sinh vào lớp                              │
│  ──────────────────────────────────────────────── │
│  Học sinh: Nguyễn Văn A                           │
│  [Chọn lớp          ▼]                            │
│                               [Hủy] [Gán lớp]    │
└───────────────────────────────────────────────────┘
```

### 5.4. Mẫu trang xem điểm (Student)

```
┌─────────────────────────────────────────────────────┐
│  ┌────┐  Bảng điểm                                  │
│  │ 📊 │  Kết quả học tập • 8 môn học                │
│  └────┘                                              │
├─────────────────────────────────────────────────────┤
│  Summary Cards (4 thẻ ngang)                         │
│  ┌──────────┬──────────┬──────────┬──────────┐       │
│  │ 📈       │ 🏆       │ ⭐       │ 🥇       │       │
│  │ Điểm TB  │ Môn Giỏi │ Môn Khá  │ Cao nhất │       │
│  │ 7.5      │ 3        │ 4        │ 9.2      │       │
│  │ Khá      │ / 8 môn  │ / 8 môn  │ Toán     │       │
│  └──────────┴──────────┴──────────┴──────────┘       │
├─────────────────────────────────────────────────────┤
│  Chi tiết điểm theo môn                              │
│  ┌────────┬──────┬──────┬──────┬──────┬──────┬─────┐ │
│  │Môn học │TX1   │TX2   │GK    │CK    │ĐTBM  │XL   │ │
│  ├────────┼──────┼──────┼──────┼──────┼──────┼─────┤ │
│  │Toán    │8.0   │9.0   │8.5   │9.5   │🟢9.20│Giỏi │ │
│  │Văn     │7.0   │6.5   │7.0   │8.0   │🔵7.45│Khá  │ │
│  │Anh     │—     │—     │—     │—     │  —   │     │ │
│  └────────┴──────┴──────┴──────┴──────┴──────┴─────┘ │
│  ─────────────────────────────────────────────────── │
│  Tổng ĐTB: 7.50                    Xếp loại: Khá   │
└─────────────────────────────────────────────────────┘
```

### 5.5. Responsive Design

[MainLayout](file:///d:/DACN/Student_service/frontend/src/components/MainLayout.jsx#L59) sử dụng MUI breakpoints:

```javascript
const isMobile = useMediaQuery(theme.breakpoints.down('md'));
// md = 900px → isMobile = true khi width < 900px
```

| Màn hình | Layout |
|----------|--------|
| **Desktop** (≥900px) | AppBar với Navigation Buttons inline |
| **Mobile** (<900px) | AppBar thu gọn + Drawer (slide from right) |

---

## 6. Component gọi đối tượng ra sao

### Pattern chung: Component → Service → API → Backend

```mermaid
graph LR
    A["Page Component<br/>(StudentGrades.jsx)"] -->|"import"| B["Service Module<br/>(studentService.js)"]
    B -->|"import"| C["Axios Instance<br/>(api.js)"]
    C -->|"HTTP + JWT"| D["Spring Boot API"]
    D -->|"JSON Response"| C
    C -->|"response.data"| B
    B -->|"return data"| A
    A -->|"setState(data)"| A
```

### Ví dụ cụ thể: StudentGrades load điểm

```javascript
// 1️⃣ StudentGrades.jsx - Component gọi Service
import { studentService } from '../../services/studentService';

useEffect(() => {
  (async () => {
    try {
      setGrades(await studentService.getGrades());  // ← Gọi service
    } catch {
      setError('Không thể tải bảng điểm');
    } finally {
      setLoading(false);
    }
  })();
}, []);  // ← [] = chạy 1 lần khi mount

// 2️⃣ studentService.js - Service gọi API
async getGrades() {
  const res = await api.get('/students/grades');  // ← Gọi axios
  return res.data;                                 // ← Trả về JSON body
}

// 3️⃣ api.js - Axios automatic JWT attachment
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;  // ← Gắn JWT
  }
  return config;
});
```

### Auto-refresh token mechanism ([api.js](file:///d:/DACN/Student_service/frontend/src/services/api.js))

```mermaid
sequenceDiagram
    participant Comp as Component
    participant Axios as Axios Instance
    participant Queue as Failed Queue
    participant Backend as Backend API

    Comp->>Axios: GET /students/grades (token hết hạn)
    Axios->>Backend: Request + expired JWT
    Backend-->>Axios: HTTP 401 Unauthorized
    
    Note over Axios: Response Interceptor kích hoạt
    
    alt Chưa refresh (isRefreshing = false)
        Axios->>Axios: isRefreshing = true
        Axios->>Backend: POST /api/refresh-token {refreshToken}
        Backend-->>Axios: {token: newJWT, refreshToken: newRefresh}
        Axios->>Axios: localStorage.setItem('token', newJWT)
        Axios->>Queue: processQueue(null, newJWT) - resolve tất cả
        Axios->>Backend: Retry GET /students/grades + newJWT
        Backend-->>Comp: 200 OK + grades data
    else Đang refresh (isRefreshing = true)
        Axios->>Queue: Push request vào failedQueue
        Note over Queue: Chờ refresh xong → auto retry
    end
```

**Tại sao cần hàng đợi (failedQueue)?**
Khi token hết hạn, nhiều request có thể gửi đồng thời → tất cả nhận 401. Nếu mỗi request đều gọi refresh thì lãng phí. Hàng đợi đảm bảo **chỉ refresh 1 lần**, sau đó tất cả request trong queue được retry với token mới.

### Pattern tải dữ liệu song song (Admin pages)

```javascript
// StudentManagement.jsx - Tải song song 2 API bằng Promise.all
const fetchData = async () => {
  setLoading(true);
  try {
    const [s, c] = await Promise.all([
      adminService.getAllStudents(),     // ← API 1
      adminService.getAllClassrooms(),   // ← API 2 (cho dropdown)
    ]);
    // ↑ 2 request chạy song song, không chờ nhau
    setStudents(s);
    setClassrooms(c);
  } catch {
    setError('Không thể tải dữ liệu');
  } finally {
    setLoading(false);
  }
};
```

### Pattern tìm kiếm với Debounce

```javascript
// StudentManagement.jsx
const [search, setSearch] = useState('');
const debouncedSearch = useDebounce(search);  // ← 300ms delay

useEffect(() => { setPage(0); }, [debouncedSearch]);  // ← Reset trang

// Lọc client-side (không gọi API lại)
const filtered = students.filter(s =>
  (s.fullName || s.username)?.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
  s.studentCode?.toLowerCase().includes(debouncedSearch.toLowerCase())
);
const paged = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
```

```mermaid
graph LR
    A["User gõ phím"] -->|"onChange"| B["search = 'nguy'"]
    B -->|"300ms debounce"| C["debouncedSearch = 'nguy'"]
    C -->|"useEffect"| D["setPage(0)"]
    C -->|"computed"| E["filtered = students.filter(...)"]
    E --> F["paged = filtered.slice(page*25, ...)"]
    F --> G["Render table với kết quả"]
```

---

## 7. Cách chỉnh sửa từng đối tượng

### 7.1. Sửa giao diện (Styling)

#### Sửa màu sắc chủ đạo
- File: [constants.js](file:///d:/DACN/Student_service/frontend/src/constants.js#L20-L25) → đổi `ROLE_COLORS`
- File: [MainLayout.jsx](file:///d:/DACN/Student_service/frontend/src/components/MainLayout.jsx#L20-L24) → đổi `ROLE_CONFIG`

#### Sửa Dark/Light theme
- File: `frontend/src/theme/theme.js` → hàm `getTheme(mode)`

#### Sửa CSS animations
- File: [index.css](file:///d:/DACN/Student_service/frontend/src/index.css) → `@keyframes` definitions

### 7.2. Sửa Menu điều hướng

- File: [MainLayout.jsx](file:///d:/DACN/Student_service/frontend/src/components/MainLayout.jsx#L26-L51) → object `NAV_ITEMS`

```javascript
// Thêm menu cho ADMIN:
const NAV_ITEMS = {
  ADMIN: [
    ...existing,
    { label: 'Báo cáo', icon: <AssessmentRounded />, path: '/admin/reports' },
    //         ↑ Label hiển thị   ↑ Icon MUI                  ↑ Route path
  ],
};
```

→ Đồng thời thêm Route mới trong [App.jsx](file:///d:/DACN/Student_service/frontend/src/App.jsx).

### 7.3. Thêm trang mới

**Ví dụ: Thêm trang "Báo cáo" cho Admin:**

1. **Tạo component:** `frontend/src/pages/admin/AdminReports.jsx`
2. **Thêm route:** Trong [App.jsx](file:///d:/DACN/Student_service/frontend/src/App.jsx), thêm:
   ```jsx
   const AdminReports = lazy(() => import('./pages/admin/AdminReports'));
   // Trong <Routes>:
   <Route path="/admin/reports" element={<AdminReports />} />
   ```
3. **Thêm menu:** Trong [MainLayout.jsx](file:///d:/DACN/Student_service/frontend/src/components/MainLayout.jsx) → `NAV_ITEMS.ADMIN`

### 7.4. Sửa Service (Frontend API calls)

Mỗi service file là 1 object chứa các async method:

```javascript
// Thêm API mới trong adminService.js:
export const adminService = {
  ...existing,
  
  // Thêm method mới:
  async getStatistics() {
    const res = await api.get('/admin/statistics');
    return res.data;
  },
};
```

### 7.5. Sửa bảng điểm (hiển thị)

- Sửa **tiêu đề cột** → [StudentGrades.jsx](file:///d:/DACN/Student_service/frontend/src/pages/student/StudentGrades.jsx#L183-L189) → `<TableCell>` text
- Sửa **công thức tính ĐTB** → [UserMapper.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/mapper/UserMapper.java#L42-L50) → `calcAverage()` (Backend)
- Sửa **xếp loại** → [StudentGrades.jsx](file:///d:/DACN/Student_service/frontend/src/pages/student/StudentGrades.jsx#L35-L40) → `getGradeLabel()` hoặc [constants.js](file:///d:/DACN/Student_service/frontend/src/constants.js#L45-L62) → `CLASSIFICATIONS`
- Sửa **màu điểm** → [StudentGrades.jsx](file:///d:/DACN/Student_service/frontend/src/pages/student/StudentGrades.jsx#L28-L33) → `getGradeColor()`

### 7.6. Sửa hằng số hiển thị

File [constants.js](file:///d:/DACN/Student_service/frontend/src/constants.js) chứa tất cả hằng số:

| Hằng số | Công dụng | Ảnh hưởng đến |
|---------|-----------|---------------|
| `ROLES` | Tên vai trò | Phân quyền route, menu |
| `ROLE_LABELS` | Nhãn hiển thị vai trò | MainLayout, Register |
| `ROLE_COLORS` | Màu theo vai trò | Toàn bộ UI |
| `GRADE_LABELS` | Tên cột điểm | TeacherStatistics |
| `CLASSIFICATIONS` | Ngưỡng xếp loại | StudentGrades, Statistics |
| `DAY_LABELS` | Nhãn ngày tiếng Việt | Schedule pages |
| `MAX_PERIODS` | Số tiết/ngày | ScheduleManagement |

### 7.7. Workflow chỉnh sửa tổng quát

> [!IMPORTANT]
> **Quy tắc chung khi sửa đối tượng:**

```mermaid
graph TD
    A["Xác định đối tượng cần sửa"] --> B{"Sửa gì?"}
    
    B -->|"Sửa dữ liệu (field mới)"| C["1. Entity → 2. DTO → 3. Mapper → 4. Service → 5. Controller → 6. Frontend Service → 7. UI Component"]
    
    B -->|"Sửa giao diện"| D["Chỉ sửa Component .jsx"]
    
    B -->|"Sửa logic nghiệp vụ"| E["Chỉ sửa Service.java (backend)"]
    
    B -->|"Thêm chức năng mới"| F["Backend: Entity → Repo → Service → Controller<br/>Frontend: Service → Page → Route → Menu"]
```

**Ví dụ thêm trường "địa chỉ" cho Student:**

| Bước | File | Thay đổi |
|------|------|----------|
| 1 | `entities/Student.java` | Thêm `@Column String address;` |
| 2 | `database.sql` | `ALTER TABLE students ADD address VARCHAR(500);` |
| 3 | `dtos/response/StudentResponse.java` | Thêm `String address;` |
| 4 | `dtos/request/ProfileUpdateRequest.java` | Thêm `String address;` |
| 5 | `mapper/UserMapper.java` | MapStruct tự động map (nếu cùng tên field) |
| 6 | `services/student/StudentService.java` | Thêm `if (request.getAddress() != null) student.setAddress(...)` |
| 7 | `frontend/src/pages/student/StudentProfile.jsx` | Thêm `<TextField>` cho address |
