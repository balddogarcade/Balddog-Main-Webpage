import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { NotificationBell } from "@/components/notifications/notification-bell";

const meta = {
  title: "UI/NotificationBell",
  component: NotificationBell,
  parameters: {
    layout: "centered",
    backgrounds: { default: "obsidian" },
  },
} satisfies Meta<typeof NotificationBell>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithUnread: Story = {
  args: {
    locale: "es",
    items: [
      {
        id: "1",
        title: "¡Te quitaron el puesto en Metal Slug!",
        body: "@rival superó tu marca en el Top 10.",
        href: "/es/games/mslug/",
        created_at: "2026-12-26T10:00:00Z",
      },
      {
        id: "2",
        title: "Nuevo seguidor",
        body: "@retro_fan empezó a seguirte.",
        href: "/es/u/retro_fan/",
        read_at: "2026-12-26T09:00:00Z",
        created_at: "2026-12-26T08:00:00Z",
      },
    ],
    onMarkAllRead: () => {},
  },
};
