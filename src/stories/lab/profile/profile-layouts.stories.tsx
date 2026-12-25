import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  mockLegendProfile,
  mockNewcomerProfile,
  mockPrivateProfile,
} from "@/stories/fixtures/profile-mocks";
import {
  LayoutSocialFeedFirst,
  LayoutStructuredDossier,
  LayoutUnifiedBlueprint,
} from "./profile-layouts";

type ProfilePreset = "legend" | "newcomer" | "private";

interface LayoutStoryArgs {
  profilePreset: ProfilePreset;
  recordsMode: "card" | "row";
  scanlinesOnCover: boolean;
}

const PROFILE_MAP = {
  legend: mockLegendProfile,
  newcomer: mockNewcomerProfile,
  private: mockPrivateProfile,
};

const meta: Meta<LayoutStoryArgs> = {
  title: "Laboratorio/Perfil Público/Layouts",
  parameters: {
    layout: "fullscreen",
  },
  argTypes: {
    profilePreset: {
      control: "inline-radio",
      options: ["legend", "newcomer", "private"],
      description: "Estado del perfil (Leyenda, Novato vacío, Privado)",
    },
    recordsMode: {
      control: "inline-radio",
      options: ["card", "row"],
      description: "Vista de récords 1CC (tarjetas grid vs tabla densa)",
    },
    scanlinesOnCover: {
      control: "boolean",
      description: "Superposición sutil de scanlines CRT en la portada",
    },
  },
  args: {
    profilePreset: "legend",
    recordsMode: "card",
    scanlinesOnCover: false,
  },
};

export default meta;
type Story = StoryObj<LayoutStoryArgs>;

export const LayoutA_StructuredDossier: Story = {
  name: "Layout A · Structured Dossier (Recomendado)",
  render: ({ profilePreset, recordsMode, scanlinesOnCover }) => (
    <LayoutStructuredDossier
      profile={PROFILE_MAP[profilePreset]}
      initialRecordsMode={recordsMode}
      scanlinesOnCover={scanlinesOnCover}
    />
  ),
};

export const LayoutB_SocialFeedFirst: Story = {
  name: "Layout B · Social Feed First (Timeline + Rail)",
  render: ({ profilePreset, recordsMode, scanlinesOnCover }) => (
    <LayoutSocialFeedFirst
      profile={PROFILE_MAP[profilePreset]}
      initialRecordsMode={recordsMode}
      scanlinesOnCover={scanlinesOnCover}
    />
  ),
};

export const LayoutC_UnifiedBlueprint: Story = {
  name: "Layout C · Unified Blueprint Grid (Single Frame)",
  render: ({ profilePreset, recordsMode, scanlinesOnCover }) => (
    <LayoutUnifiedBlueprint
      profile={PROFILE_MAP[profilePreset]}
      initialRecordsMode={recordsMode}
      scanlinesOnCover={scanlinesOnCover}
    />
  ),
};
