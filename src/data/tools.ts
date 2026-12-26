interface Tool {
    id: string;
    title: string;
    description: string;
    icon: string;
    path: `apps/${string}/index.html`;
}

export const tools: readonly Tool[] = [
    {
        id: "Inspiration",
        title: "666个写作灵感",
        description: "当你面对空白文档不知所措时，这里有666个话题瞬间激发你的创作欲。",
        icon: "🖋️",
        path: "apps/Inspiration/index.html"
    },
    {
        id: "breath",
        title: "禅定呼吸",
        description: "一个简单的视觉引导工具，跟随光晕律动，帮助你找回平静。",
        icon: "🧘‍♂️",
        path: "apps/Breath/index.html"
    },
    {
        id: "pomodoro",
        title: "极简番茄钟",
        description: "舍弃一切干扰元素的纯粹计时器，专注于当下的 25 分钟。",
        icon: "⏳",
        path: "apps/Pomodoro/index.html"
    },
    {
        id: "muyu_clicker",
        title: "解压敲击 (电子木鱼)",
        description: "点击头像释放压力，获取随机的赞美鼓励与满屏彩带反馈。",
        icon: "🥁",
        path: "apps/Muyu/index.html"
    },
    {
        id: "hitokoto_api",
        title: "一言 (Hitokoto)",
        description: "总有一句话，能触动你的心弦。通过官方 API 获取随机名言金句。",
        icon: "💬",
        path: "apps/Hitokoto/index.html"
    }
];
