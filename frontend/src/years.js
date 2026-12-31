// The year a card can be made for. In December that includes next year.
export function creatableYears(now = new Date()) {
    const year = now.getFullYear();
    return now.getMonth() === 11 ? [year, year + 1] : [year];
}

// Which of these years to show first: this year, or else the latest
export function defaultYear(years, now = new Date()) {
    const year = now.getFullYear();
    return years.includes(year) ? year : years.length ? Math.max(...years) : null;
}
