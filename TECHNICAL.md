# Dovetail Client Portal — Technical Documentation

## 1. Overview

**Dovetail Client Portal** (`dovetail-client-portal`) is a React SPA that lets authenticated clients manage Dynamics 365 support cases and quotes. The frontend talks to a backend exposed through **Azure API Management (APIM)**; this repository contains only the client application—no database or server code.

---

## 2. Architecture

```
Browser (React SPA)
    │  fetch + Ocp-Apim-Subscription-Key
    ▼
Azure APIM  →  Backend API (CRM / D365-oriented)
    │
    ▼
Azure Static Web Apps (hosting)
```

| Layer          | Responsibility                                                    |
| -------------- | ----------------------------------------------------------------- |
| **UI**         | Pages, layout, modals, tables, filters                            |
| **State**      | Auth/modal React context; TanStack Query for server data          |
| **API client** | `src/apis/` — typed `fetch` wrappers to APIM operations           |
| **Session**    | JWT session in `localStorage` (`dovetail.auth.session`)           |
| **Host**       | Azure Static Web Apps + SPA fallback (`staticwebapp.config.json`) |

**Provider stack:** `QueryClientProvider` → `BrowserRouter` → `AuthProvider` → `ModalProvider` → routes.

---

## 3. Technology Stack

| Area          | Technology                                                 |
| ------------- | ---------------------------------------------------------- |
| Framework     | React 19, TypeScript 5.9                                   |
| Build         | Vite 7                                                     |
| Routing       | React Router DOM 7                                         |
| Data fetching | TanStack React Query 5                                     |
| Styling       | Tailwind CSS 4 (`@tailwindcss/vite`), `src/libs/theme.css` |
| Icons         | Lucide React                                               |
| Export        | SheetJS (`xlsx`)                                           |
| Deploy        | GitHub Actions → Azure Static Web Apps                     |

**Environment variables**

| Variable                             | Purpose               |
| ------------------------------------ | --------------------- |
| `VITE_API_BASE_URL`                  | APIM base URL         |
| `VITE_API_OCP_APIM_SUBSCRIPTION_KEY` | APIM subscription key |

Branches: `dev` → agreeable-dune SWA; `main` → orange-pebble SWA.

---

## 4. Project Structure

```
DoveTail/
├── .github/workflows/     # Azure SWA CI/CD (dev + prod)
├── public/                # Favicon, staticwebapp.config.json
├── src/
│   ├── apis/              # HTTP client + domain modules
│   │   ├── accounts/      # Accounts & products
│   │   ├── auth/          # Login, register, verify, reset
│   │   ├── cases/         # Cases, escalate, detail, stats
│   │   ├── changeRequests/
│   │   ├── comments/
│   │   ├── quotes/
│   │   └── index.ts       # apiRequest / apiFormRequest
│   ├── components/        # Layout, tables, badges, popups, forms
│   ├── data/              # Static labels, option lists, legacy mock shapes
│   ├── hooks/             # useAuth, useModal, useSearch, useCasesQuery
│   ├── libs/              # Auth session, query client, theme, Excel export
│   ├── pages/
│   │   ├── auth/          # Login, register, verify, password flows
│   │   └── dashboard/     # Home, Open/All/Closed cases, Quotes
│   ├── routes/            # Paths, guards, AppRoutes
│   ├── App.tsx
│   └── main.tsx
├── package.json
└── vite.config.ts
```

---

## 5. Key Modules

| Module                | Role                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------ |
| `apis/index.ts`       | Shared `fetch` helpers; JSON + multipart; APIM key header; `ApiError`                |
| `apis/cases`          | Case CRUD-ish ops, mappers (priority/SLA/status), search/date utils, dashboard stats |
| `apis/auth`           | Contact login/register/verify/password                                               |
| `apis/quotes`         | List / accept / reject quotes                                                        |
| `apis/comments`       | Portal comments + attachments                                                        |
| `apis/changeRequests` | Change requests linked to cases                                                      |
| `apis/accounts`       | Active accounts (and products) for case logging                                      |
| `hooks/useAuth`       | Session login/logout; clears React Query on user change                              |
| `hooks/useModal`      | Global modals: log case, change request, comments, case detail                       |
| `libs/authSession`    | Persist/validate JWT session (`exp` claim)                                           |
| `libs/queryClient`    | Infinite `staleTime`; `refreshCaseLists()` invalidation helper                       |
| `libs/exportReport`   | Client-side `.xlsx` export                                                           |

---

## 6. Core Functionalities

1. **Authentication** — Register, email activation code, login, forgot/update password
2. **Dashboard** — Active D365 cases, priority filters, escalate / view escalation
3. **Case management** — Open / All / Closed lists with search, date range, Excel export
4. **Log case** — Multipart create with account, product, category, priority, attachments
5. **Comments** — View threaded portal comments; post with optional attachments
6. **Change requests** — Create CR against a linked case with supporting docs
7. **Quotes** — List, filter by status, accept (PO + document) or reject
8. **Case detail** — Full case payload including related entities and attachments

---

## 7. Routing & Access Control

| Path                                                                     | Access        | Page                |
| ------------------------------------------------------------------------ | ------------- | ------------------- |
| `/login`, `/register`, `/verify`, `/forgot-password`, `/update-password` | Guest only    | Auth                |
| `/`                                                                      | Authenticated | Home (active cases) |
| `/open`                                                                  | Authenticated | Open cases          |
| `/quotes`                                                                | Authenticated | Quotes              |
| `/cases`                                                                 | Authenticated | All cases           |
| `/closed`                                                                | Authenticated | Closed cases        |

- `GuestRoute` → redirect to `/` if authenticated
- `ProtectedRoute` → redirect to `/login` if not
- Authenticated shell: `AppLayout` (TopNav, Sidebar, Footer, global modals)

---

## 8. APIs

Base: `VITE_API_BASE_URL` + operation name.  
Headers: `Content-Type: application/json` (JSON calls), `Ocp-Apim-Subscription-Key`.  
Bearer token wiring exists but is currently commented out in `apiRequest`.

### Auth

| Operation          | Method | Notes                                                       |
| ------------------ | ------ | ----------------------------------------------------------- |
| `CheckEmailExists` | POST   | `{ Email }` → `{ Exists }`                                  |
| `LoginContact`     | POST   | `{ Email, Password }` → `{ Token, ContactId, Email, Name }` |
| `RegisterContact`  | POST   | First/Last name, email, password                            |
| `VerifyAccessCode` | POST   | `{ email, code }`                                           |
| `ResetPassword`    | POST   | `{ Email, NewPassword }`                                    |

### Cases

| Operation                | Method | Notes                                      |
| ------------------------ | ------ | ------------------------------------------ |
| `GetActiveCases`         | GET    | `contactId`, `page`, `pageSize`            |
| `GetAllCases`            | GET    | Same pagination                            |
| `GetClosedCases`         | GET    | Same pagination                            |
| `GetCaseDetail/{caseId}` | GET    | Full detail + attachments                  |
| `CreateCase`             | POST   | `multipart/form-data`                      |
| `EscalateCase`           | POST   | `{ CaseId, Reason, EscalatedByContactId }` |
| `GetEscalationDetails`   | GET    | `caseId`                                   |

### Quotes / Comments / CRs / Accounts

| Operation                       | Method | Notes                                                  |
| ------------------------------- | ------ | ------------------------------------------------------ |
| `GetQuotes`                     | GET    | Paginated by `contactId`                               |
| `AcceptQuote`                   | POST   | FormData: `quoteId`, `poNumber`, optional `poDocument` |
| `RejectQuote`                   | POST   | Quote id, reason option value, comments                |
| `GetPortalComments`             | GET    | `caseId`, `contactId`, pagination                      |
| `UpdateCaseComment`             | POST   | FormData + optional `attachments`                      |
| `CreateChangeRequest`           | POST   | FormData linked to case                                |
| `GetCaseChangeRequestInfo`      | GET    | Prefill options by `contactId`                         |
| `GetActiveAccounts/{contactId}` | GET    | Account picker                                         |
| `GetCustomerProduct`            | GET    | Available (partially unused in UI)                     |

**List response shape (cases/quotes/comments):**  
`{ Page, PageSize, TotalRecords, TotalPages, HasMore, Data }`

Default list page size in client: **1000** (comments: **10**).

---

## 9. Data Model (Client View of Backend)

There is **no local database**. Domain entities are typed DTOs mirroring the CRM/API.

### Session (`AuthUser`)

`Token` (JWT) · `ContactId` · `Email` · `Name`

### Case (`ActiveCase`)

`Id` · `Title` · `CaseNumber` · `CreatedOn` · `ResolutionDate?` · `Status` · `CaseAge` · `Sla` · `Priority` · `CustomerReference?` · `AccountId?` · `IsEscalated?`

### Case detail (`CaseDetail`)

Adds description, priority/category codes, person responsible, comment fields, related `Account` / `Contact` / `Product` / `SubCategory`, and `Attachments[]` (`FileName`, `DocumentBody`).

### Quote (`QuoteItem`)

`Id` · `QuoteNumber` · `Title` · `Status` · `CreatedOn` · `Subject` · `Product` · `QuoteAcceptedOn` · `QuoteRejectedOn`

### Supporting catalogs (UI constants)

Categories (option values 0–6), subcategories, products, environments, priority codes (1–3), quote rejection reasons (1–4).

Client mappers normalize CRM strings into UI tones: priority `p1|p2|p3`, SLA `risk|watch|ok`, catalog status `open|pending|closed`.

---

## 10. Important Workflows

### 10.1 Registration & activation

1. `CheckEmailExists` → `RegisterContact`
2. User verifies via `VerifyAccessCode` (email + code from query/state)
3. Login; `403` + `PENDING_ACTIVATION` redirects to verify

### 10.2 Login / session

1. `LoginContact` → store session → navigate home
2. Token expiry checked on read; invalid session cleared
3. Logout clears storage and React Query cache

### 10.3 Password reset

1. Forgot password → `CheckEmailExists`
2. Update password page → `ResetPassword`

### 10.4 Log case

1. Load accounts via `GetActiveAccounts`
2. Submit FormData (`subject`, `details`, `AccountId`, `product`, category/subcategory, responsible, client ref, `priorityCode`, `attachments`)
3. `CreateCase` → invalidate case list queries

### 10.5 Escalate case

1. `EscalateCase` with reason + contact id
2. Progress UI from `GetEscalationDetails` (stages: Client Escalation → Auto-Ack → Staff Review → Client Response)

### 10.6 Comments & change requests

- Comments: select case → `GetPortalComments` / `UpdateCaseComment`
- CR: `GetCaseChangeRequestInfo` → `CreateChangeRequest` (FormData + supporting doc option values)

### 10.7 Quote accept / reject

- Accept: FormData with PO number + optional PO document
- Reject: JSON with rejection reason option + comments
- Terminal statuses hide actions

### 10.8 List / filter / export

Pages load paginated API data, then apply client-side search, priority/status, and date-range filters. Excel export uses `exportPortalReport`.

---

## 11. Caching & Mutations

- Queries default: `staleTime: Infinity`, no refetch on focus, `retry: 1`
- Keys: `active-cases`, `closed-cases`, `all-cases`, `cases` (+ `contactId`, page)
- After create/update/escalate/quote/comment/CR: `refreshCaseLists()` invalidates those keys

---

## 12. Deployment Notes

- Build: `npm run build` → `dist/`
- SWA `navigationFallback` rewrites to `/index.html` for SPA routes
- Secrets supply per-environment API URL and APIM key at build time

---

## 13. Local Development

```bash
cd DoveTail
npm install
# Set VITE_API_BASE_URL and VITE_API_OCP_APIM_SUBSCRIPTION_KEY in .env
npm run dev
```

Scripts: `dev` · `build` · `preview`
