export const metadata = {
  title: "Submit a Service Request | Sipan Danielyan",
  description:
    "Submit an IT support, installation, server, network, CCTV, monitoring, or software request from anywhere in Armenia.",
  alternates: { canonical: "/service-request" },
  openGraph: {
    title: "IT Service Request | Sipan Danielyan",
    description: "Remote IT support and installation requests across Armenia.",
    url: "/service-request",
    type: "website",
    siteName: "RoyalArm",
    images: ["/assets/royalarm-logo-512.png"],
  },
};

export default function ServiceRequestLayout({ children }) {
  return children;
}
