## 1. 架构设计

```mermaid
graph TD
    A[用户手机] --> B[React Native App]
    B --> C[Expo Camera]
    B --> D[TensorFlow Lite]
    B --> E[SQLite本地数据库]
    B --> F[Supabase后端]
    
    subgraph "前端应用"
        B
        C
        D
        E
    end
    
    subgraph "云服务"
        F
        G[AI模型服务]
        H[营养数据库]
    end
    
    F --> G
    F --> H
```

## 2. 技术栈描述

- **前端框架**: React Native@0.72 + Expo@49
- **初始化工具**: expo-cli
- **状态管理**: Redux Toolkit + RTK Query
- **UI组件库**: React Native Elements + 自定义组件
- **AI/ML**: TensorFlow Lite@2.13 (本地模型) + TensorFlow.js (云端模型)
- **数据库**: SQLite (本地) + Supabase (云端)
- **后端服务**: Supabase (PostgreSQL + Auth + Storage)
- **图像处理**: Expo Camera + React Native Image Picker

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 相机识别页面（首页） |
| /history | 历史记录页面 |
| /nutrition | 营养分析页面 |
| /profile | 个人中心页面 |
| /settings | 设置页面 |
| /food-detail/:id | 食物详情页面 |
| /edit-food/:id | 编辑食物记录页面 |

## 4. API定义

### 4.1 食物识别API

```
POST /api/food/recognize
```

请求参数：
| 参数名 | 参数类型 | 是否必需 | 描述 |
|--------|----------|----------|------|
| image | string | 是 | Base64编码的图片数据 |
| user_id | string | 是 | 用户ID |

响应参数：
| 参数名 | 参数类型 | 描述 |
|--------|----------|------|
| food_name | string | 食物名称 |
| confidence | number | 识别置信度 (0-1) |
| calories_per_100g | number | 每100克卡路里 |
| nutrition_info | object | 详细营养信息 |

示例响应：
```json
{
  "food_name": "苹果",
  "confidence": 0.95,
  "calories_per_100g": 52,
  "nutrition_info": {
    "protein": 0.3,
    "fat": 0.2,
    "carbs": 14.0,
    "fiber": 2.4
  }
}
```

### 4.2 历史记录API

```
GET /api/food/history
```

请求参数：
| 参数名 | 参数类型 | 是否必需 | 描述 |
|--------|----------|----------|------|
| user_id | string | 是 | 用户ID |
| date_from | string | 否 | 开始日期 (YYYY-MM-DD) |
| date_to | string | 否 | 结束日期 (YYYY-MM-DD) |
| limit | number | 否 | 返回记录数量限制 |

## 5. 服务器架构图

```mermaid
graph TD
    A[客户端请求] --> B[API网关层]
    B --> C[认证中间件]
    C --> D[业务逻辑层]
    D --> E[数据访问层]
    E --> F[(PostgreSQL数据库)]
    D --> G[AI模型服务]
    D --> H[营养数据库服务]
    
    subgraph "Supabase服务层"
        B
        C
    end
    
    subgraph "应用逻辑层"
        D
    end
    
    subgraph "数据存储层"
        E
        F
    end
    
    subgraph "外部服务"
        G
        H
    end
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    USERS ||--o{ FOOD_RECORDS : creates
    USERS ||--o{ USER_PREFERENCES : has
    FOOD_RECORDS ||--|| FOOD_DATABASE : references
    
    USERS {
        uuid id PK
        string email UK
        string phone UK
        string password_hash
        string nickname
        date birth_date
        number height
        number weight
        string gender
        string language
        timestamp created_at
        timestamp updated_at
    }
    
    FOOD_RECORDS {
        uuid id PK
        uuid user_id FK
        uuid food_id FK
        string food_name
        number weight_grams
        number total_calories
        string image_path
        timestamp recorded_at
        json nutrition_details
    }
    
    FOOD_DATABASE {
        uuid id PK
        string name
        string category
        number calories_per_100g
        number protein_per_100g
        number fat_per_100g
        number carbs_per_100g
        number fiber_per_100g
        json other_nutrients
        boolean is_custom
    }
    
    USER_PREFERENCES {
        uuid id PK
        uuid user_id FK
        string preferred_units
        boolean offline_mode
        json notification_settings
        json privacy_settings
    }
```

### 6.2 数据定义语言

用户表 (users)
```sql
-- 创建用户表
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    nickname VARCHAR(100),
    birth_date DATE,
    height_cm INTEGER,
    weight_kg DECIMAL(5,2),
    gender VARCHAR(10) CHECK (gender IN ('male', 'female', 'other')),
    language VARCHAR(10) DEFAULT 'zh-CN',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);
```

食物记录表 (food_records)
```sql
-- 创建食物记录表
CREATE TABLE food_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    food_id UUID REFERENCES food_database(id),
    food_name VARCHAR(200) NOT NULL,
    weight_grams DECIMAL(6,2) NOT NULL,
    total_calories DECIMAL(7,2) NOT NULL,
    image_path TEXT,
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    nutrition_details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_food_records_user_id ON food_records(user_id);
CREATE INDEX idx_food_records_recorded_at ON food_records(recorded_at DESC);
CREATE INDEX idx_food_records_food_id ON food_records(food_id);
```

食物数据库表 (food_database)
```sql
-- 创建食物数据库表
CREATE TABLE food_database (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    category VARCHAR(100),
    calories_per_100g DECIMAL(6,2) NOT NULL,
    protein_per_100g DECIMAL(5,2) DEFAULT 0,
    fat_per_100g DECIMAL(5,2) DEFAULT 0,
    carbs_per_100g DECIMAL(5,2) DEFAULT 0,
    fiber_per_100g DECIMAL(5,2) DEFAULT 0,
    other_nutrients JSONB,
    is_custom BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_food_database_name ON food_database(name);
CREATE INDEX idx_food_database_category ON food_database(category);
```

### 6.3 权限设置

```sql
-- 匿名用户权限（只读基础食物数据）
GRANT SELECT ON food_database TO anon;

-- 认证用户权限（完整数据访问）
GRANT ALL PRIVILEGES ON food_records TO authenticated;
GRANT SELECT ON food_database TO authenticated;
GRANT SELECT, UPDATE ON users TO authenticated;

-- RLS策略（行级安全）
ALTER TABLE food_records ENABLE ROW LEVEL SECURITY;

-- 用户只能查看和修改自己的记录
CREATE POLICY "用户只能查看自己的食物记录" ON food_records
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "用户只能修改自己的食物记录" ON food_records
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "用户只能删除自己的食物记录" ON food_records
    FOR DELETE USING (auth.uid() = user_id);
```