# FEMS UI/UX Design Specification

## Design System

### Color Palette

| Token | Hex | Usage |
|-------|-----|-------|
| Flame Primary | `#ea580c` | CTAs, active nav, accents |
| Slate Dark | `#0b1120` | Sidebar background |
| Slate Light | `#f8fafc` | Page background |
| Success | `#22c55e` | Success toasts, completed status |
| Error | `#ef4444` | Errors, expired items, delete actions |
| Warning | `#f59e0b` | Pending inspections |

### Typography

- **Display**: Outfit (headings, stats)
- **Body**: DM Sans (content, forms)

### Components

- Rounded corners (12–16px radius)
- Card shadows with subtle elevation
- Gradient buttons (flame-600 → flame-500)
- Icon library: Lucide React

---

## Screen Mockups

### 1. Login Page (`/login`)

**Layout**: Split screen — left brand panel (dark gradient), right form panel

**Elements**:
- FEMS logo with flame icon
- Email and password inputs with icons
- Show/hide password toggle
- "Sign In" gradient button
- Link to registration
- Demo credentials info box

**Responsive**: Left panel hidden on mobile; full-width form

---

### 2. Registration Page (`/register`)

**Layout**: Centered card on gradient background

**Elements**:
- First name, last name (2-column on desktop)
- Email, password, confirm password
- Password requirements hint
- "Create Account" button

---

### 3. Dashboard (`/dashboard`)

**Layout**: Sidebar + main content area

**Elements**:
- 4 stat cards: Total Extinguishers, Upcoming Inspections, Expired, Expiring Soon
- Quick Actions grid (Manage, Schedule, Log, Reports)
- Safety Reminder card (dark gradient)
- Role badge display

---

### 4. User Management (`/users`) — Admin only

**Elements**:
- Search bar + role filter dropdown
- Data table: Name, Email, Role badge, Status, Role selector
- Pagination controls

---

### 5. Fire Extinguisher Management (`/extinguishers`)

**Elements**:
- "Add Extinguisher" button (admin/inspector)
- Search + type filter
- Table: Serial, Location, Type badge, Size, Expiry (red if expired)
- Edit/Delete action icons
- Modal form for create/edit
- Delete confirmation dialog: "Are you sure you want to delete this record?"

---

### 6. Inspection Scheduling (`/inspections`)

**Elements**:
- Status filter dropdown
- Table: Serial, Location, Inspector, Date, Time, Status badge
- Schedule modal: Extinguisher select, Inspector select, Date, Time, Notes
- Status colors: pending (yellow), completed (green), upcoming (blue)

---

### 7. Maintenance Logging (`/maintenance`)

**Elements**:
- "Log Maintenance" button
- Table: Serial, Action, Date, Inspector, Conditions
- Modal form: Extinguisher, Action Taken, Date, Conditions Noted

---

### 8. Reports Dashboard (`/reports`)

**Elements**:
- Period toggle: Daily / Monthly / Yearly
- Export buttons: CSV, PDF
- 4 report cards: Inventory, Inspection Status, Expired, Maintenance History
- Summary statistics with color-coded metrics

---

### 9. Profile Management (`/profile`)

**Tabs**:
1. **Profile** — Edit name and email
2. **Password** — Change password with confirmation dialog; forgot password form
3. **Notifications** — Unread/read notification list

---

## Interaction Patterns

### Confirmation Popups

Used for: Delete record, Logout, Change password, Update record

```
Title: "Are you sure you want to delete this record?"
Buttons: [Cancel] [Yes, Continue]
```

### Toast Notifications (bottom-center)

- Success: Green icon — "Record created successfully."
- Error: Red icon — "Invalid credentials." / "Access denied."

### Pagination

All list views show: "Page X of Y (Z records)" with prev/next arrows

---

## Responsive Breakpoints

| Breakpoint | Behavior |
|------------|----------|
| Mobile (<640px) | Collapsible sidebar, stacked forms |
| Tablet (640–1024px) | 2-column grids |
| Desktop (>1024px) | Full sidebar, 4-column stat cards |

---

## Figma Implementation Notes

To recreate in Figma:
1. Create a design system frame with color styles and text styles
2. Build component library: Button (Primary/Secondary/Danger), Input, Card, Table Row, Badge, Modal
3. Create frames for each screen at 1440px (desktop) and 375px (mobile)
4. Use auto-layout for responsive component behavior
5. Link screens with prototype flows: Login → Dashboard → each module

The implemented React UI matches this specification with the fire-safety themed design described above.
