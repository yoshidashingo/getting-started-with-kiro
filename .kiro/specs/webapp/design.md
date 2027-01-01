# Webアプリケーション 設計書

## 概要

React、Node.js/Express、PostgreSQLを使用したフルスタックWebアプリケーションを実装します。フロントエンド、バックエンド、データベースをコンテナに分け、Docker化により開発・運用の効率化を図ります。JWT認証、RESTful API、レスポンシブデザインを特徴とする現代的なWebアプリケーションです。

## アーキテクチャ

### システム全体構成

```
webapp/
├── frontend/                 # React フロントエンド
│   ├── src/
│   │   ├── components/       # UIコンポーネント
│   │   ├── pages/           # ページコンポーネント
│   │   ├── hooks/           # カスタムフック
│   │   ├── services/        # API通信
│   │   ├── utils/           # ユーティリティ
│   │   └── styles/          # スタイル定義
│   ├── public/              # 静的ファイル
│   └── package.json
├── backend/                  # Node.js バックエンド
│   ├── src/
│   │   ├── controllers/     # コントローラー
│   │   ├── models/          # データモデル
│   │   ├── routes/          # ルート定義
│   │   ├── middleware/      # ミドルウェア
│   │   ├── services/        # ビジネスロジック
│   │   └── utils/           # ユーティリティ
│   └── package.json
├── database/                 # データベース設定
│   ├── migrations/          # マイグレーション
│   └── seeds/               # シードデータ
├── docker-compose.yml        # Docker設定
├── .github/workflows/        # CI/CD設定
└── README.md
```

### 技術スタック

**フロントエンド:**
- React 18 + TypeScript
- React Router v6 (ルーティング)
- Axios (HTTP通信)
- Tailwind CSS (スタイリング)
- React Hook Form (フォーム管理)
- TanStack Query v5 (サーバー状態の管理・キャッシュ)

**バックエンド:**
- Node.js + Express
- TypeScript
- Prisma (ORM)
- JWT (認証)
- bcrypt (パスワードハッシュ化)
- Joi (バリデーション)

**データベース:**
- PostgreSQL 17
- Redis (セッション・キャッシュ)

**インフラ・ツール:**
- Docker & Docker Compose
- GitHub Actions (CI/CD)
- ESLint + Prettier (コード品質)
- Jest (テスト)

## コンポーネントとインターフェース

### 1. フロントエンド アーキテクチャ

#### 1.1 コンポーネント構造

```typescript
// src/components/common/Button.tsx
interface ButtonProps {
  variant: 'primary' | 'secondary' | 'danger';
  size: 'sm' | 'md' | 'lg';
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant,
  size,
  onClick,
  disabled = false,
  children
}) => {
  const baseClasses = 'font-medium rounded-lg transition-colors';
  const variantClasses = {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white',
    secondary: 'bg-gray-200 hover:bg-gray-300 text-gray-900',
    danger: 'bg-red-600 hover:bg-red-700 text-white'
  };
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg'
  };

  return (
    <button
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
};
```

#### 1.2 ページコンポーネント

```typescript
// src/pages/Dashboard.tsx
export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  // 利用者ごとにキャッシュを分け、ログイン後だけ取得する
  const { data: tasks, isLoading, error } = useQuery({
    queryKey: ['tasks', user?.id],
    queryFn: fetchTasks,
    enabled: user !== null
  });

  if (!user) return <p>ログインしてください。</p>;
  if (isLoading) return <LoadingSpinner />;
  if (error) return <ErrorMessage error={error} />;
  if (!tasks) return <LoadingSpinner />;

  return (
    <div className="container mx-auto px-4 py-8">
      <Header user={user} />
      <TaskList tasks={tasks} />
      <CreateTaskForm />
    </div>
  );
};
```

#### 1.3 カスタムフック

```typescript
// src/hooks/useAuth.tsx
interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
  register: (userData: RegisterData) => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

// アプリ全体を囲み、ログイン状態を1か所で管理する
export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [isRestoring, setIsRestoring] = useState(() => localStorage.getItem('token') !== null);

  // 再読み込みしたときに、保存したトークンから利用者を復元する
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    let ignore = false;
    authService
      .getCurrentUser()
      .then(restored => {
        if (!ignore) setUser(restored);
      })
      .catch(() => {
        if (!ignore) localStorage.removeItem('token');
      })
      .finally(() => {
        if (!ignore) setIsRestoring(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  const login = async (credentials: LoginCredentials) => {
    const response = await authService.login(credentials);
    localStorage.setItem('token', response.token);
    setUser(response.user);
  };

  const register = async (userData: RegisterData) => {
    const response = await authService.register(userData);
    localStorage.setItem('token', response.token);
    setUser(response.user);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    queryClient.clear(); // 前の利用者のデータを残さない
  };

  // 復元が終わるまで画面を出さず、復元とログインが同時に進まないようにする
  if (isRestoring) return <LoadingSpinner />;

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: user !== null, login, logout, register }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthState => {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuthはAuthProviderの中で使ってください');
  return auth;
};
```

`AuthProvider`は、TanStack Queryの`QueryClientProvider`の内側に置きます。

`localStorage`に保存したトークンは、XSSの脆弱性があると盗まれます。本番で使う場合は、`HttpOnly`のCookieとCSRF対策の組み合わせを検討します。

### 2. バックエンド アーキテクチャ

#### 2.1 コントローラー

```typescript
// src/controllers/TaskController.ts
export class TaskController {
  async getTasks(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user.id;
      const tasks = await taskService.getTasksByUserId(userId);
      res.json({ success: true, data: tasks });
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        message: 'Failed to fetch tasks' 
      });
    }
  }

  async createTask(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { title, description, priority } = req.body;
      const userId = req.user.id;
      
      const task = await taskService.createTask({
        title,
        description,
        priority,
        userId
      });
      
      res.status(201).json({ success: true, data: task });
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ 
          success: false, 
          message: error.message 
        });
      } else {
        res.status(500).json({ 
          success: false, 
          message: 'Failed to create task' 
        });
      }
    }
  }
}
```

#### 2.2 サービス層

```typescript
// src/services/TaskService.ts
export class TaskService {
  constructor(private taskRepository: TaskRepository) {}

  async getTasksByUserId(userId: string): Promise<Task[]> {
    return await this.taskRepository.findByUserId(userId);
  }

  async createTask(taskData: CreateTaskDto): Promise<Task> {
    // バリデーション
    const validatedData = await this.validateTaskData(taskData);
    
    // ビジネスロジック
    const task = await this.taskRepository.create({
      ...validatedData,
      status: TaskStatus.PENDING,
      createdAt: new Date()
    });

    return task;
  }

  private async validateTaskData(data: CreateTaskDto): Promise<CreateTaskDto> {
    const schema = Joi.object({
      title: Joi.string().min(1).max(255).required(),
      description: Joi.string().max(1000).optional(),
      priority: Joi.string().valid('low', 'medium', 'high').required(),
      userId: Joi.string().uuid().required()
    });

    const { error, value } = schema.validate(data);
    if (error) {
      throw new ValidationError(error.details[0].message);
    }

    return value;
  }
}
```

#### 2.3 データモデル

```typescript
// src/models/Task.ts
export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
}

export enum TaskStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed'
}

export enum TaskPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high'
}

```

Prismaのスキーマです。DBの列名は、後述のSQLに合わせて`@map`で指定します。

```prisma
enum TaskStatus {
  pending
  in_progress
  completed

  @@map("task_status")
}

enum TaskPriority {
  low
  medium
  high

  @@map("task_priority")
}

model User {
  id           String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  email        String   @unique @db.VarChar(255)
  passwordHash String   @map("password_hash") @db.VarChar(255)
  firstName    String   @map("first_name") @db.VarChar(100)
  lastName     String   @map("last_name") @db.VarChar(100)
  createdAt    DateTime @default(now()) @map("created_at") @db.Timestamptz
  updatedAt    DateTime @default(now()) @updatedAt @map("updated_at") @db.Timestamptz
  tasks        Task[]

  @@map("users")
}

model Task {
  id          String       @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  title       String       @db.VarChar(255)
  description String?
  status      TaskStatus   @default(pending)
  priority    TaskPriority
  userId      String       @map("user_id") @db.Uuid
  user        User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt   DateTime     @default(now()) @map("created_at") @db.Timestamptz
  updatedAt   DateTime     @default(now()) @updatedAt @map("updated_at") @db.Timestamptz
  completedAt DateTime?    @map("completed_at") @db.Timestamptz

  @@index([userId])
  @@index([status])
  @@map("tasks")
}
```

### 3. 認証システム

#### 3.1 JWT認証ミドルウェア

```typescript
// src/middleware/auth.ts
export const authenticateToken = (
  req: AuthRequest, 
  res: Response, 
  next: NextFunction
): void => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ message: 'Access token required' });
    return;
  }

  jwt.verify(token, process.env.JWT_SECRET!, { algorithms: ['HS256'] }, (err, user) => {
    if (err) {
      res.status(401).json({ message: 'Invalid token' });
      return;
    }
    
    req.user = user as JwtPayload;
    next();
  });
};
```

#### 3.2 パスワードハッシュ化

```typescript
// src/services/AuthService.ts
export class AuthService {
  async hashPassword(password: string): Promise<string> {
    const saltRounds = 12;
    return await bcrypt.hash(password, saltRounds);
  }

  async comparePassword(password: string, hash: string): Promise<boolean> {
    return await bcrypt.compare(password, hash);
  }

  generateToken(user: User): string {
    return jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET!,
      { expiresIn: '24h' }
    );
  }
}
```

## データモデル

### データベーススキーマ

```sql
CREATE TYPE task_status AS ENUM ('pending', 'in_progress', 'completed');
CREATE TYPE task_priority AS ENUM ('low', 'medium', 'high');

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Tasks table
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  status task_status NOT NULL DEFAULT 'pending',
  priority task_priority NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMPTZ
);

-- Indexes
CREATE INDEX tasks_user_id_idx ON tasks(user_id);
CREATE INDEX tasks_status_idx ON tasks(status);
-- emailはUNIQUE制約でインデックスが作られる
```

### API レスポンス形式

```typescript
// 成功レスポンス
interface ApiResponse<T> {
  success: true;
  data: T;
  message?: string;
}

// エラーレスポンス
interface ApiError {
  success: false;
  message: string;
  errors?: ValidationError[];
}

// ページネーション
interface PaginatedResponse<T> {
  success: true;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
```

## エラーハンドリング

### 1. フロントエンドエラー処理

```typescript
// src/components/ErrorBoundary.tsx
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error?: Error }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
    // エラーレポーティングサービスに送信
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-fallback">
          <h2>Something went wrong</h2>
          <button onClick={() => this.setState({ hasError: false })}>
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
```

### 2. バックエンドエラー処理

```typescript
// src/middleware/errorHandler.ts
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  console.error(err.stack);

  if (err instanceof ValidationError) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: err.details
    });
    return;
  }

  if (err instanceof NotFoundError) {
    res.status(404).json({
      success: false,
      message: 'Resource not found'
    });
    return;
  }

  // デフォルトエラー
  res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
};
```

## テスト戦略

### 1. フロントエンドテスト

```typescript
// src/components/__tests__/Button.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '../common/Button';

describe('Button Component', () => {
  test('renders button with correct text', () => {
    render(
      <Button variant="primary" size="md" onClick={() => {}}>
        Click me
      </Button>
    );
    
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  test('calls onClick when clicked', () => {
    const handleClick = jest.fn();
    render(
      <Button variant="primary" size="md" onClick={handleClick}>
        Click me
      </Button>
    );
    
    fireEvent.click(screen.getByText('Click me'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
```

### 2. バックエンドテスト

```typescript
// src/controllers/__tests__/TaskController.test.ts
import request from 'supertest';
import { app } from '../../app';
import { createTestUser, createAuthToken } from '../helpers/testHelpers';

describe('Task Controller', () => {
  let authToken: string;
  let userId: string;

  beforeEach(async () => {
    const user = await createTestUser();
    userId = user.id;
    authToken = createAuthToken(user);
  });

  test('GET /api/tasks returns user tasks', async () => {
    const response = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  test('POST /api/tasks creates new task', async () => {
    const taskData = {
      title: 'Test Task',
      description: 'Test Description',
      priority: 'medium'
    };

    const response = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${authToken}`)
      .send(taskData)
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.data.title).toBe(taskData.title);
  });
});
```

## セキュリティ

### 1. 認証・認可

```typescript
// JWT設定
const jwtConfig = {
  secret: process.env.JWT_SECRET!,
  expiresIn: '24h',
  algorithm: 'HS256' as const
};

// CORS設定
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  optionsSuccessStatus: 200
};
```

### 2. 入力検証

```typescript
// バリデーションスキーマ
const createTaskSchema = Joi.object({
  title: Joi.string().min(1).max(255).required(),
  description: Joi.string().max(1000).optional(),
  priority: Joi.string().valid('low', 'medium', 'high').required()
});

const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  // bcrypt は先頭 72 バイトしか使わないので、超える入力は拒否する
  password: Joi.string().min(8).max(72, 'utf8').pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).required(),
  firstName: Joi.string().min(1).max(100).required(),
  lastName: Joi.string().min(1).max(100).required()
});
```

## パフォーマンス最適化

### 1. フロントエンド最適化

```typescript
// React.memo でコンポーネント最適化
export const TaskItem = React.memo<TaskItemProps>(({ task, onUpdate }) => {
  return (
    <div className="task-item">
      <h3>{task.title}</h3>
      <p>{task.description}</p>
    </div>
  );
});

// useMemo でコンピューテッド値をキャッシュ
const filteredTasks = useMemo(() => {
  return tasks.filter(task => 
    task.title.toLowerCase().includes(searchTerm.toLowerCase())
  );
}, [tasks, searchTerm]);

// React.lazy で動的インポート
const Dashboard = React.lazy(() =>
  import('./pages/Dashboard').then(module => ({ default: module.Dashboard }))
);
```

### 2. バックエンド最適化

```typescript
// データベースクエリ最適化
const getTasksWithPagination = async (userId: string, page: number, limit: number) => {
  return await prisma.task.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * limit,
    take: limit,
    include: {
      user: {
        select: { firstName: true, lastName: true }
      }
    }
  });
};

// Redis キャッシュ
const getCachedTasks = async (userId: string): Promise<Task[] | null> => {
  const cached = await redis.get(`tasks:${userId}`);
  return cached ? JSON.parse(cached) : null;
};
```

## デプロイメント

### Docker設定

設定の全文は[docker-compose.yml](../../../examples/webapp-backup/docker-compose.yml)にあります。次の方針で構成します。

- `JWT_SECRET`とデータベースのパスワードは環境変数で渡す。未設定なら起動を止める
- 外部に公開するポートは`127.0.0.1`に限定する
- データベースとRedisは、コンテナ同士の通信だけで使う

### CI/CD パイプライン

設定の全文は[CI](../../../examples/webapp-backup/.github/workflows/ci.yml)と[デプロイ](../../../examples/webapp-backup/.github/workflows/deploy.yml)にあります。

- プルリクエストと`main`への変更で、テストとビルドを実行する
- デプロイはCIの成功を確認した後、手動で開始する
- デプロイ後にヘルスチェックを行い、失敗したら以前のバージョンに戻す

## まとめ

この設計により、フルスタックWebアプリケーションを段階的に実装します。モジュラー設計、適切な分離、包括的なテスト戦略により、品質の高いソフトウェアを効率的に開発・運用できます。