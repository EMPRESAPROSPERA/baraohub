import React, { useState } from 'react';
import { 
    Activity, 
    Code, 
    Copy, 
    Database, 
    Download, 
    ExternalLink, 
    FileCode, 
    HelpCircle,
    Home,
    Layout,
    LifeBuoy,
    Monitor,
    MousePointer2,
    Rocket,
    Save,
    Search,
    Settings2,
    Shield,
    Smartphone,
    Trash2,
    Upload,
    Wrench,
    Zap
} from "lucide-react";
import { useToast } from "@/core/ui/hooks/useToast";
import { Button } from "@/core/ui/library/button";
import { Switch } from "@/core/ui/library/switch";
import { Label } from "@/core/ui/library/label";
import { Input } from "@/core/ui/library/input";
import { Badge } from "@/core/ui/library/badge";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Separator } from "@/core/ui/library/separator";
import { useIsSuperAdmin } from '@/core/modules/users/hooks/useUserPermissions';
import { cn } from "@/core/ui/utils";

// --- Types ---
interface SettingItem {
    id: string;
    label: string;
    description: string;
    type: 'toggle' | 'input' | 'button' | 'textarea';
    placeholder?: string;
    actionLabel?: string;
}

interface SettingSection {
    id: string;
    title: string;
    settings: SettingItem[];
}

interface Category {
    id: string;
    label: string;
    icon: React.ReactNode;
    sections: SettingSection[];
}

// --- Configuration Data (Faithful to Divi Assistant) ---
const CATEGORIES: Category[] = [
    {
        id: 'dashboard',
        label: 'Dashboard',
        icon: <Home className="w-4 h-4" />,
        sections: [
            {
                id: 'status',
                title: 'System Health',
                settings: [
                    { id: 'status_report', label: 'Generate System Report', description: 'Collects all technical details for support.', type: 'button', actionLabel: 'Copy Report' }
                ]
            }
        ]
    },
    {
        id: 'startup',
        label: 'Startup Actions',
        icon: <Rocket className="w-4 h-4" />,
        sections: [
            {
                id: 'maintenance',
                title: 'Maintenance Mode',
                settings: [
                    { id: 'enable_maintenance', label: 'Enable Maintenance Mode', description: 'Redirect non-admins to a maintenance page.', type: 'toggle' },
                    { id: 'maintenance_msg', label: 'Custom Message', description: 'Message displayed during maintenance.', type: 'input', placeholder: 'Coming back soon...' }
                ]
            },
            {
                id: 'support_access',
                title: 'Support Support',
                settings: [
                    { id: 'temp_login', label: 'Temporary Login Link', description: 'Create a 24h magic link for support staff.', type: 'button', actionLabel: 'Generate Link' }
                ]
            }
        ]
    },
    {
        id: 'utility',
        label: 'Utility',
        icon: <Wrench className="w-4 h-4" />,
        sections: [
            {
                id: 'media',
                title: 'Media Library',
                settings: [
                    { id: 'enable_svg', label: 'Enable SVG Uploads', description: 'Safe-toggle for .svg file support.', type: 'toggle' }
                ]
            },
            {
                id: 'navigation',
                title: 'Menu Enhancements',
                settings: [
                    { id: 'shortcode_menus', label: 'Shortcodes in Menus', description: 'Allows usage of [shortcodes] in navigation labels.', type: 'toggle' }
                ]
            }
        ]
    },
    {
        id: 'builder',
        label: 'The Builder',
        icon: <Layout className="w-4 h-4" />,
        sections: [
            {
                id: 'visual_builder',
                title: 'Builder Tweaks',
                settings: [
                    { id: 'hide_help', label: 'Hide Help Button', description: 'Removes the fixed "?" button in the builder.', type: 'toggle' },
                    { id: 'classic_editor', label: 'Enable Classic UI', description: 'Force the legacy builder interface.', type: 'toggle' }
                ]
            }
        ]
    },
    {
        id: 'cleanup',
        label: 'Clean Up',
        icon: <Trash2 className="w-4 h-4" />,
        sections: [
            {
                id: 'cache',
                title: 'Cache Management',
                settings: [
                    { id: 'clear_builder_cache', label: 'Clear Builder Local Storage', description: 'Resets all local history and preferences.', type: 'button', actionLabel: 'Wipe Local Data' },
                    { id: 'clear_server_cache', label: 'Clear Server Cache', description: 'Flush all static CSS/JS generators.', type: 'button', actionLabel: 'Clear All' }
                ]
            }
        ]
    },
    {
        id: 'snippets',
        label: 'Code Snippets',
        icon: <Code className="w-4 h-4" />,
        sections: [
            {
                id: 'css_snippets',
                title: 'Global CSS',
                settings: [
                    { id: 'custom_css', label: 'Additional CSS', description: 'Injects code into the <head> of all pages.', type: 'textarea', placeholder: '/* Write your CSS here... */' }
                ]
            },
            {
                id: 'js_snippets',
                title: 'Global Scripts',
                settings: [
                    { id: 'custom_js', label: 'Footer Scripts', description: 'Injects code before </body>.', type: 'textarea', placeholder: '// Paste tracking code here...' }
                ]
            }
        ]
    }
];

export default function SystemAssistant() {
    const isSuperAdmin = useIsSuperAdmin();
    const { toast } = useToast();
    const [activeCategory, setActiveCategory] = useState(CATEGORIES[0].id);
    const [searchQuery, setSearchQuery] = useState('');

    const currentCategory = CATEGORIES.find(c => c.id === activeCategory) || CATEGORIES[0];

    // --- Actions ---
    const handleAction = (id: string) => {
        toast({
            title: "Success",
            description: `Action "${id}" performed successfully.`,
        });
    };

    if (!isSuperAdmin) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-slate-50">
                <div className="text-center p-8 bg-white rounded-xl shadow-sm border">
                    <Shield className="w-16 h-16 text-red-500 mx-auto mb-4 animate-pulse" />
                    <h1 className="text-2xl font-bold text-slate-900">Access Denied</h1>
                    <p className="text-slate-500 mt-2 max-w-xs">You must be a Super Admin to access the System Assistant.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-screen bg-[#f1f5f9] overflow-hidden text-slate-900 font-sans">
            {/* --- SIDEBAR --- */}
            <aside className="w-[260px] bg-white border-r flex flex-col shadow-sm z-20">
                <div className="p-6">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="w-10 h-10 bg-purple-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-purple-200">
                            <Zap className="w-6 h-6 fill-current" />
                        </div>
                        <div>
                            <h2 className="font-bold text-lg leading-tight">Assistant</h2>
                            <p className="text-[10px] text-purple-600 font-bold tracking-widest uppercase">Baron Nexus Core</p>
                        </div>
                    </div>

                    <div className="relative mb-6">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input 
                            placeholder="Find features..." 
                            className="pl-9 bg-slate-50 border-none text-xs h-9 focus-visible:ring-purple-500"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>

                <ScrollArea className="flex-1 px-3 pb-6">
                    <nav className="space-y-1">
                        {CATEGORIES.map(cat => (
                            <button
                                key={cat.id}
                                onClick={() => setActiveCategory(cat.id)}
                                className={cn(
                                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group",
                                    activeCategory === cat.id 
                                        ? "bg-purple-600 text-white shadow-md shadow-purple-100" 
                                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                )}
                            >
                                <span className={cn(
                                    "p-1.5 rounded-md transition-colors",
                                    activeCategory === cat.id ? "bg-white/20" : "bg-slate-100 group-hover:bg-slate-200"
                                )}>
                                    {cat.icon}
                                </span>
                                {cat.label}
                            </button>
                        ))}
                    </nav>
                </ScrollArea>

                <div className="p-4 border-t mt-auto">
                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-2">
                        <span>Version</span>
                        <span>v2.1.1</span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-purple-600 h-full w-[85%] rounded-full" />
                    </div>
                </div>
            </aside>

            {/* --- MAIN CONTENT --- */}
            <main className="flex-1 flex flex-col relative overflow-hidden">
                {/* Fixed Top Bar */}
                <header className="h-[72px] bg-white border-b flex items-center justify-between px-8 z-10 shadow-sm">
                    <div className="flex items-center gap-2 text-slate-500 text-sm">
                        <Settings2 className="w-4 h-4" />
                        <span>Core</span>
                        <span className="opacity-30">/</span>
                        <span className="text-slate-900 font-semibold">{currentCategory.label}</span>
                    </div>

                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="sm" className="text-slate-500 text-xs gap-2">
                            <Upload className="w-4 h-4" /> Import
                        </Button>
                        <Button variant="ghost" size="sm" className="text-slate-500 text-xs gap-2">
                            <Download className="w-4 h-4" /> Export
                        </Button>
                        <Separator orientation="vertical" className="h-4 mx-2" />
                        <Button className="bg-purple-600 hover:bg-purple-700 text-white gap-2 shadow-lg shadow-purple-100" size="sm">
                            <Save className="w-4 h-4" /> Save Changes
                        </Button>
                    </div>
                </header>

                {/* Content Area */}
                <ScrollArea className="flex-1">
                    <div className="max-w-4xl mx-auto p-12 space-y-10 pb-32">
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight mb-2">{currentCategory.label}</h1>
                            <p className="text-slate-500 text-lg">Manage your {currentCategory.label.toLowerCase()} settings and system preferences.</p>
                        </div>

                        {currentCategory.sections.map(section => (
                            <div key={section.id} className="space-y-6">
                                <div className="flex items-center gap-4">
                                    <h3 className="font-bold text-slate-400 uppercase tracking-widest text-xs whitespace-nowrap">{section.title}</h3>
                                    <Separator className="flex-1" />
                                </div>

                                <div className="grid gap-6">
                                    {section.settings.map(setting => (
                                        <div 
                                            key={setting.id} 
                                            className="bg-white p-6 rounded-xl border shadow-sm flex items-start gap-6 hover:border-purple-200 transition-colors"
                                        >
                                            <div className="flex-1 space-y-1">
                                                <Label className="text-base font-bold text-slate-900">{setting.label}</Label>
                                                <p className="text-sm text-slate-500 leading-relaxed">{setting.description}</p>
                                            </div>

                                            <div className="w-[300px] flex justify-end">
                                                {setting.type === 'toggle' && (
                                                    <Switch className="data-[state=checked]:bg-purple-600" />
                                                )}
                                                {setting.type === 'input' && (
                                                    <Input placeholder={setting.placeholder} className="text-sm bg-slate-50" />
                                                )}
                                                {setting.type === 'textarea' && (
                                                    <textarea 
                                                        className="w-full min-h-[120px] p-3 rounded-lg border bg-slate-950 text-slate-100 font-mono text-xs focus:ring-2 focus:ring-purple-500 outline-none" 
                                                        placeholder={setting.placeholder}
                                                    />
                                                )}
                                                {setting.type === 'button' && (
                                                    <Button variant="secondary" onClick={() => handleAction(setting.id)} className="gap-2">
                                                        {setting.id === 'status_report' ? <Copy className="w-4 h-4" /> : <Zap className="w-4 h-4" />}
                                                        {setting.actionLabel}
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </ScrollArea>

                {/* Status Footer Overlay */}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white/80 backdrop-blur-md px-4 py-2 rounded-full border shadow-xl flex items-center gap-4 z-10 transition-all hover:scale-105">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Database Optimized</span>
                    </div>
                    <Separator orientation="vertical" className="h-3" />
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-purple-500 rounded-full" />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Cloud Sync Active</span>
                    </div>
                </div>
            </main>
        </div>
    );
}
