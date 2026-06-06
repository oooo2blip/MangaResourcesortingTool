"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Upload, AlertCircle, Tags, History, Heart, BarChart3 } from "lucide-react";

const navItems = [
  { href: "/", label: "浏览", icon: BookOpen },
  { href: "/import", label: "导入", icon: Upload },
  { href: "/pending", label: "待处理", icon: AlertCircle },
  { href: "/tags", label: "标签", icon: Tags },
  { href: "/history", label: "历史", icon: History },
  { href: "/favorites", label: "收藏", icon: Heart },
  { href: "/stats", label: "统计", icon: BarChart3 },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-60 border-r border-gray-800 h-screen sticky top-0 p-4 flex flex-col gap-1">
      <div className="mb-6 px-3">
        <h1 className="text-lg font-bold">Manga Tool</h1>
        <p className="text-xs text-gray-500">资源管理系统</p>
      </div>
      <nav className="flex flex-col gap-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                isActive
                  ? "bg-white/10 text-white"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Icon size={18} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
