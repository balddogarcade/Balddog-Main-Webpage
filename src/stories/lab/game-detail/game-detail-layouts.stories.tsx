import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  mockGameComplete,
  mockGameMinimalFallback,
  mockGameNeoGeoFree,
} from "@/stories/fixtures/game-detail-mocks";
import type {
  BannerVariant,
  MediaPresentation,
} from "./game-detail-primitives";
import {
  LayoutArcadeDossier,
  LayoutCabinetStageFirst,
  LayoutUnifiedBlueprint,
} from "./game-detail-layouts";

type GamePreset = "complete" | "neogeo_free" | "minimal_fallback";

interface LayoutStoryArgs {
  gamePreset: GamePreset;
  bannerVariant: BannerVariant;
  mediaPresentation: MediaPresentation;
  scanlinesOnBanner: boolean;
  showLeaderboardSlot: boolean;
}

const GAME_MAP = {
  complete: mockGameComplete,
  neogeo_free: mockGameNeoGeoFree,
  minimal_fallback: mockGameMinimalFallback,
};

const meta: Meta<LayoutStoryArgs> = {
  title: "Laboratorio/Detalle de Juego/Layouts",
  parameters: {
    layout: "fullscreen",
  },
  argTypes: {
    gamePreset: {
      control: "inline-radio",
      options: ["complete", "neogeo_free", "minimal_fallback"],
      description: "Preset de juego (Aliens completo, Aero Fighters Free Play, Fallback mínimo)",
    },
    bannerVariant: {
      control: "select",
      options: ["marquee", "ingame-backdrop", "split-marquee", "blueprint-fallback"],
      description: "Presentación del banner superior (Layouts A y B)",
    },
    mediaPresentation: {
      control: "inline-radio",
      options: ["bento-grid", "tabs-stage", "archive-strip"],
      description: "Presentación de la galería de artes y capturas",
    },
    scanlinesOnBanner: {
      control: "boolean",
      description: "Overlay sutil de scanlines CRT en el banner",
    },
    showLeaderboardSlot: {
      control: "boolean",
      description: "Mostrar slot opcional de Top Récords 1CC (mock)",
    },
  },
  args: {
    gamePreset: "complete",
    bannerVariant: "marquee",
    mediaPresentation: "bento-grid",
    scanlinesOnBanner: false,
    showLeaderboardSlot: true,
  },
};

export default meta;
type Story = StoryObj<LayoutStoryArgs>;

export const LayoutA_ArcadeDossier: Story = {
  name: "Layout A · Arcade Dossier (Recomendado)",
  render: (args) => (
    <LayoutArcadeDossier
      game={GAME_MAP[args.gamePreset]}
      bannerVariant={args.bannerVariant}
      mediaPresentation={args.mediaPresentation}
      scanlinesOnBanner={args.scanlinesOnBanner}
      showLeaderboardSlot={args.showLeaderboardSlot}
    />
  ),
};

export const LayoutB_UnifiedBlueprint: Story = {
  name: "Layout B · Unified Blueprint Frame (Single Grid)",
  args: {
    bannerVariant: "split-marquee",
    mediaPresentation: "tabs-stage",
  },
  render: (args) => (
    <LayoutUnifiedBlueprint
      game={GAME_MAP[args.gamePreset]}
      bannerVariant={args.bannerVariant}
      mediaPresentation={args.mediaPresentation}
      scanlinesOnBanner={args.scanlinesOnBanner}
      showLeaderboardSlot={args.showLeaderboardSlot}
    />
  ),
};

export const LayoutC_CabinetStageFirst: Story = {
  name: "Layout C · Cabinet Stage First (Media & Play Focus)",
  args: {
    mediaPresentation: "bento-grid",
  },
  render: (args) => (
    <LayoutCabinetStageFirst
      game={GAME_MAP[args.gamePreset]}
      mediaPresentation={args.mediaPresentation}
      showLeaderboardSlot={args.showLeaderboardSlot}
    />
  ),
};
