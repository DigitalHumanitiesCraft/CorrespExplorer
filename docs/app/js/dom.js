// Builds elements. Text always enters as text, so nothing from a source can become markup.
export function make(tag, properties = {}, ...children) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(properties)) {
        if (value === undefined || value === null) continue;
        if (name === 'on') for (const [event, run] of Object.entries(value)) node.addEventListener(event, run);
        else if (name === 'class') node.className = value;
        else if (name in node && name !== 'role') node[name] = value;
        else node.setAttribute(name, value);
    }
    node.append(...children.flat().filter(child => child !== null && child !== undefined));
    return node;
}
export const button = (text, run, properties = {}) => make('button', { type: 'button', ...properties, on: { click: run } }, text);
