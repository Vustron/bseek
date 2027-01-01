// site/js/tabs.js : button group that keeps one item pressed

export const initTabs = (group, items, onPick, label = (item) => item.name) => {
  const pick = (index) => {
    [...group.children].forEach((button, place) => button.setAttribute('aria-pressed', place === index));
    onPick(items[index]);
  };
  group.innerHTML = items.map((item) => `<button type="button">${label(item)}</button>`).join('');
  [...group.children].forEach((button, index) => button.addEventListener('click', () => pick(index)));
  pick(0);
};
