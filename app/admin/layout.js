export const dynamic = "force-dynamic";

export const viewport = {
  themeColor: "#080b10",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata = {
  title: "RoyalArm Control — SysAdmin App",
  description: "Centralized control app for all RoyalArm websites, apps, users, and services.",
  manifest: "/manifest.webmanifest",
  robots: { index: false, follow: false, nocache: true },
  appleWebApp: {
    capable: true,
    title: "RoyalArm Control",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/assets/sysadmin/icon-192.svg",
    apple: "/assets/sysadmin/icon-192.svg",
  },
};

export default function AdminLayout({ children }) {
  return children;
}
