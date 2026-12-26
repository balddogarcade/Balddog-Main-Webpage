import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CreateBountyModal } from "./create-bounty-modal";

const meta: Meta<typeof CreateBountyModal> = {
  title: "Arcade/CreateBountyModal",
  component: CreateBountyModal,
  parameters: { layout: "fullscreen" },
};

export default meta;
type Story = StoryObj<typeof CreateBountyModal>;

export const Default: Story = {
  args: {
    isOpen: true,
    onClose: () => {},
    gameId: "00000000-0000-0000-0000-000000000001",
    gameTitle: "Metal Slug",
    gameSlug: "mslug",
    locale: "es",
  },
};
