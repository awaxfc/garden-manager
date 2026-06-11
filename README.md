# 🌱 Verdant — Garden Manager

A beautiful, modern garden management web app built for beginner and casual gardeners. Track your plants, never miss a watering, and visualize your garden layout.

**Built with:** React + TypeScript + Vite + Tailwind CSS

## Features

- **Dashboard** — At-a-glance stats, plants needing attention, and the next 5 upcoming tasks.
- **My Plants (CRUD)** — Add, edit, delete plants. Fields include: name, type (dropdown of common veggies/herbs), planted date, expected harvest, watering frequency (days), notes, and optional photo URL.
- **Smart Task System** — Automatic recurring watering tasks. Mark watering, fertilizing, pruning, harvesting, or custom tasks complete. Completing a watering automatically schedules the next one.
- **Visual Garden Grid** — 5×6 beautiful garden plot. Drag unplaced plants from the nursery onto the grid. Drag plants already on the grid to rearrange. Click empty cells or placed plants. Quick water and remove actions.
- **Plant Detail View** — Large photo/emoji, care info, one-tap "Water now", quick-add other tasks, edit, delete, toggle garden placement.
- **Filters & Search** — On My Plants and Tasks views. Filter by "needs water", "harvest soon", overdue/today/etc.
- **Local Persistence** — Everything is saved automatically to your browser's localStorage. Refresh-safe.
- **Dark Mode** — Gorgeous green-themed dark mode (follows system preference + manual toggle).
- **Delightful UX** — Toasts, smooth transitions, empty states, mobile-friendly floating action button, keyboard-accessible.

## Getting Started

### Prerequisites
- Node.js 18+ and npm (or pnpm / yarn)

### Installation & Run

```bash
cd garden-manager

# Install dependencies
npm install

# Start the development server (opens automatically)
npm run dev
```

Then visit http://localhost:5173

### Build for production

```bash
npm run build
npm run preview
```

## How to use (beginner friendly)

1. **Add your first plants** — Click the prominent green "Add Plant" button. Fill in the friendly form. Start with what you actually planted this season.
2. **Water plants** — Every plant card has a **Water** button. Use it liberally — Verdant will calculate the next due date using your chosen watering frequency.
3. **Place plants in the garden** — Go to **Garden Grid**. Drag plants from the "Nursery" list on the left onto the soil grid. Drag plants already placed to move them around. It feels like arranging a real garden bed.
4. **Stay on top of tasks** — The **Tasks** tab shows everything coming up. Check things off as you do them in real life.
5. **Use the dashboard daily** — It surfaces the plants that are thirsty and your most pressing care items.

## Data model (for the curious)

- **Plant**: id, name, type, plantedDate, expectedHarvestDate?, wateringFrequency (days), notes?, photoUrl?, position {row,col}?, lastWatered?
- **Task**: id, plantId, type ('water' | 'fertilize' | 'prune' | 'harvest' | 'other'), dueDate, completed, completedAt?

Watering tasks are special: marking complete both records `lastWatered` and auto-creates the next recurring task.

## Customization ideas

- Add more plant types in `src/types/index.ts`
- Change grid size (GRID_ROWS / GRID_COLS)
- Connect to a real backend later (localStorage is easy to swap)
- Add plant growth stage visuals or photo upload (via FileReader + base64)

## CSV Import

Click **Import CSV** (next to Add Plant in the header, or in the My Plants toolbar).

Supported columns (case/spacing/punctuation tolerant):
- `name`, `Common Name`, `Botanical Name`, ...
- `type`, `Type`, `Plant Group`, ...
- `planting_date`, `Year Planted`, `year`, `year_planted`, ...
- `notes`, `Notes`, ...

- Years like `2020` or `2025` are automatically turned into `2020-01-01`.
- Rows without a usable plant name are skipped (toast tells you how many).
- Imported plants get a default watering schedule and initial task.
- Your existing plants are preserved; new ones are appended.

Tested to robustly handle real exported garden lists with messy headers and "Year Planted" data.

## Screenshots? 

Just run it! The UI is intentionally calm, green-forward, high-contrast, and works beautifully in both light and dark.

## License

MIT — feel free to grow your own version.

Happy gardening! 🪴
