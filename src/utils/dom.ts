export function requiredElement(id: string) {
    const element = document.getElementById(id);
    if (!element) throw new Error(`缺少页面控件 ${id}`);
    return element;
}
