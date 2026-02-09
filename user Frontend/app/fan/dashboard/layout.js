import FanDashboardLayout from "./FanDashboardLayout";

export const metadata = {
    title: "Fans On Chain - Dashboard",
};

export default function FanRootLayout({ children }) {
    return <FanDashboardLayout>{children}</FanDashboardLayout>;
}

