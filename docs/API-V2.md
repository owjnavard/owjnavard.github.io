# قرارداد API — نسخه ۲ (لایه پروژه)

نسخه ۲ روی همه مسیرهای نسخه ۱ (`docs/API.md`) اضافه می‌شود؛ آن‌ها بدون
تغییر باقی می‌مانند. مسیرهای زیر لایه مدیریت پروژه را پوشش می‌دهند.

همه‌شان از `src/lib/api/project-api.ts` صدا زده می‌شوند و قواعد عمومی
(توکن، قالب پاسخ، خطا) همانی است که در `API.md` آمده.

## مشتریان و پروژه‌ها

| متد فرانت | HTTP | مسیر |
|---|---|---|
| `papi.clients()` | GET | `/clients` |
| `papi.saveClient(c)` | POST | `/clients` |
| `papi.projects(archived)` | GET | `/projects?archived=0\|1` |
| `papi.project(id)` | GET | `/projects/{id}` |
| `papi.saveProject(p)` | POST / PUT | `/projects` یا `/projects/{id}` |
| `papi.archiveProject(id, v)` | PATCH | `/projects/{id}/archive` |

## آسانسورها

| متد فرانت | HTTP | مسیر |
|---|---|---|
| `papi.elevators(projectId)` | GET | `/projects/{id}/elevators` |
| `papi.elevator(id)` | GET | `/elevators/{id}` |
| `papi.saveElevator(e)` | POST / PUT | `/projects/{id}/elevators` یا `/elevators/{id}` |
| `papi.deleteElevator(id)` | DELETE | `/elevators/{id}` |

## درخواست‌ها و پیشنهادها

| متد فرانت | HTTP | مسیر |
|---|---|---|
| `papi.requests(projectId?)` | GET | `/projects/{id}/requests` یا `/requests` |
| `papi.request(id)` | GET | `/requests/{id}` |
| `papi.saveRequest(r)` | POST / PUT | `/requests` یا `/requests/{id}` |
| `papi.deleteRequest(id)` | DELETE | `/requests/{id}` |
| `papi.decideOffer(rid, oid, true)` | POST | `/requests/{rid}/offers/{oid}/accept` |
| `papi.decideOffer(rid, oid, false)` | POST | `/requests/{rid}/offers/{oid}/reject` |

**مهم:** با پذیرش یک پیشنهاد، سرور باید اقلام آن درخواست را با وضعیت
`approved` به انبار پروژه اضافه کند و بقیه پیشنهادها را `rejected` کند.
این منطق الان سمت فرانت شبیه‌سازی شده و باید سمت سرور تکرار شود.

## انبار پروژه

| متد فرانت | HTTP | مسیر |
|---|---|---|
| `papi.inventory(projectId)` | GET | `/projects/{id}/inventory` |
| `papi.setInventoryStatus(id, s)` | PATCH | `/inventory/{id}/status` |

اقلام انبار **نباید** مسیر ایجاد یا حذف مستقیم داشته باشند؛ هر تغییر در
ترکیب اقلام فقط از مسیر پذیرش درخواست انجام می‌شود.

## وظایف و تیکت

| متد فرانت | HTTP | مسیر |
|---|---|---|
| `papi.tasks(projectId, elevatorId?)` | GET | `/projects/{id}/tasks?elevator={id}` |
| `papi.saveTask(t)` | POST / PUT | `/tasks` یا `/tasks/{id}` |
| `papi.addTicketMessage(...)` | POST | `/tasks/{id}/ticket` |

## تاریخچه

| متد فرانت | HTTP | مسیر |
|---|---|---|
| `papi.history(projectId)` | GET | `/projects/{id}/history` |

رویدادها را **سرور** بسازد، نه کلاینت. هر تغییر در پروژه، آسانسور،
درخواست، انبار و وظیفه باید یک رکورد تاریخچه تولید کند.

## فرمول‌ها و دستورالعمل‌ها (مدیر)

| متد فرانت | HTTP | مسیر |
|---|---|---|
| `papi.formulas()` | GET | `/admin/formulas` |
| `papi.saveFormula(f)` | POST / PUT | `/admin/formulas` یا `/admin/formulas/{id}` |
| `papi.deleteFormula(id)` | DELETE | `/admin/formulas/{id}` |
| `papi.instructions()` | GET | `/admin/instructions` |
| `papi.saveInstruction(i)` | POST / PUT | `/admin/instructions` یا `/admin/instructions/{id}` |
| `papi.deleteInstruction(id)` | DELETE | `/admin/instructions/{id}` |

## اسکیمای پیشنهادی MySQL

```sql
clients          id, name, company, phone, email

projects         id, code UNIQUE, name, client_id FK, client_rep,
                 client_rep_phone, address JSON,
                 status ENUM('inquiry','in_progress','done','halted'),
                 manager_id FK, archived BOOL, note TEXT, created_at

elevators        id, project_id FK, name, description,
                 kind ENUM('traction-gearless','traction-geared',
                           'hydraulic-indirect','hydraulic-direct'),
                 stops, travel DECIMAL(6,2), travel_manual BOOL,
                 floor_height, capacity_persons, capacity_kg,
                 suspension TINYINT, speed DECIMAL(4,2),
                 options JSON, stage, created_at
                 INDEX (project_id)

elevator_stops   id, elevator_id FK, idx, label,
                 ceiling_height NULL, height NULL,
                 entry_front BOOL, entry_rear BOOL, entry_side BOOL

elevator_techs   id, elevator_id FK, role, name, phone

requests         id, code UNIQUE, project_id FK, elevator_id NULL FK,
                 kind ENUM('company','package','smart'),
                 title, note TEXT,
                 status ENUM('draft','sent','awaiting_offer',
                             'offer_received','approved'),
                 created_at
request_lines    id, request_id FK, product_id NULL FK, title, spec,
                 quantity, unit
request_offers   id, request_id FK, seller_id FK, total BIGINT,
                 lead_time_days, valid_until,
                 note, status ENUM('pending','accepted','rejected'), created_at

project_items    id, project_id FK, elevator_id NULL FK, product_id NULL FK,
                 request_id NULL FK, title, part_number, quantity, unit,
                 status ENUM('approved','not_approved','ordered','supplying',
                             'ready','shipped','delivered'),
                 updated_at

tasks            id, project_id FK, elevator_id NULL FK, stage,
                 title, assignee, status ENUM('not_started','in_progress','done'),
                 due_date, description TEXT
task_files       id, task_id FK, kind ENUM('image','file','audio'), name, path
task_messages    id, task_id FK, author, role, body TEXT, created_at

history          id, project_id FK, kind, title, detail, actor, created_at
                 INDEX (project_id, created_at)

formulas         id, name, category, applies_to JSON, expression TEXT,
                 variables JSON, output, output_unit, note, active BOOL
instructions     id, stage, title, applies_to JSON, default_assignee_role,
                 offset_days, body TEXT
```

### نکته‌ها

- `travel` را بر حسب متر و `floor_height` را بر حسب سانتی‌متر نگه دارید؛
  فرانت هم همین را فرض می‌کند.
- ردیف چاهک (`idx = 0`) همیشه با شاخص `PIT` ساخته شود و قابل ویرایش نباشد.
- `capacity_kg` پیش‌فرض `capacity_persons × 75` است ولی کاربر می‌تواند
  عوضش کند، پس هر دو را ذخیره کنید — یکی را از دیگری حساب نکنید.
