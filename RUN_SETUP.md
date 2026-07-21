# Run Setup

## Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- [Bun](https://bun.sh/) (runtime)

## Main App Commands

| Command | Description |
|---------|-------------|
| `npm install` | Install dependencies |
| `npm run dev` | Start dev server (port 3001) |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:push` | Push schema to DB |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:reset` | Reset database |

## Mini-Services

### wa-service (WhatsApp bridge, port 3002)

| Command | Description |
|---------|-------------|
| `cd mini-services/wa-service && npm install` | Install dependencies |
| `cd mini-services/wa-service && npm run dev` | Start wa-service (port 3002) |

## Order to Run

```
Terminal 1:  cd mini-services/wa-service  && npm run dev    (port 3002)
Terminal 2:  npm run dev                                     (port 3001)
```

## Quick Start (First Time)

```bash
# Main app
npm install
npm run db:generate
npm run db:push

# WA service
cd mini-services/wa-service
npm install
```

## Quick Start (Afterwards)

```bash
# Terminal 1
cd mini-services/wa-service && npm run dev

# Terminal 2
npm run dev
```
