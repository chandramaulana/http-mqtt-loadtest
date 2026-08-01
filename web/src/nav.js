import {
  IconGauge,
  IconCpu,
  IconSliders,
  IconActivity,
  IconFileText,
  IconSettings,
} from "./components/Icons.jsx";

/**
 * Single source of truth for navigation: the sidebar renders from this, and the
 * navbar resolves the current page's title/subtitle from it.
 */
export const NAV_SECTIONS = [
  {
    label: "Monitoring",
    items: [
      {
        id: "overview",
        label: "Overview",
        icon: IconGauge,
        title: "Overview",
        subtitle: "Ringkasan device, run terakhir, dan status sistem.",
      },
      {
        id: "live",
        label: "Live Monitor",
        icon: IconActivity,
        title: "Live Monitor",
        subtitle: "Metrik real-time dari run yang sedang berjalan.",
      },
    ],
  },
  {
    label: "Pengujian",
    items: [
      {
        id: "devices",
        label: "Devices",
        icon: IconCpu,
        title: "Devices",
        subtitle: "Kelola kredensial device HTTP dan MQTT yang dipakai load test.",
      },
      {
        id: "configure",
        label: "Configure Run",
        icon: IconSliders,
        title: "Configure Run",
        subtitle: "Susun skenario: device, rate, payload, durasi, dan ramp-up.",
      },
    ],
  },
  {
    label: "Hasil",
    items: [
      {
        id: "reports",
        label: "Reports",
        icon: IconFileText,
        title: "Reports",
        subtitle: "Riwayat run, detail metrik, export, dan perbandingan tren.",
      },
    ],
  },
  {
    label: "Sistem",
    items: [
      {
        id: "settings",
        label: "Settings",
        icon: IconSettings,
        title: "Settings & About",
        subtitle: "Informasi build, koneksi backend, dan referensi aplikasi.",
      },
    ],
  },
];

export const NAV_ITEMS = NAV_SECTIONS.flatMap((s) => s.items);

export function findNavItem(id) {
  return NAV_ITEMS.find((item) => item.id === id) ?? NAV_ITEMS[0];
}
