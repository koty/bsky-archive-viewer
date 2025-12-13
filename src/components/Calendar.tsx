import React, { useState, useMemo } from 'react';
import type { BskyPost } from '../utils/carParser';

interface CalendarProps {
    posts: BskyPost[];
    currentYear?: number;
    currentMonth?: number;
    onDateClick: (date: string) => void;
}

const Calendar: React.FC<CalendarProps> = ({ posts, currentYear, currentMonth, onDateClick }) => {
    // Default to today if no props provided, but respect props if they exist (even if 0)
    const initialDate = useMemo(() => {
        const today = new Date();
        const y = currentYear ?? today.getFullYear();
        const m = currentMonth ?? today.getMonth();
        return new Date(y, m, 1);
    }, [currentYear, currentMonth]);

    const [displayDate, setDisplayDate] = useState(initialDate);


    const year = displayDate.getFullYear();
    const month = displayDate.getMonth();

    // Get active dates from posts
    const activeDates = useMemo(() => {
        const dates = new Set<string>();
        posts.forEach(post => {
            const d = new Date(post.createdAt);
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            dates.add(`${y}-${m}-${day}`);
        });
        return dates;
    }, [posts]);

    // Calendar logic
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 = Sun

    // Adjust for Monday start (0 = Mon, 6 = Sun)
    // standard: Sun=0, Mon=1...
    // desired: Mon=0... Sun=6
    // (day + 6) % 7 should work? 
    // Sun(0) -> 6
    // Mon(1) -> 0
    // Tue(2) -> 1
    const startingEmptyCells = (firstDayOfMonth + 6) % 7;

    const handlePrevMonth = () => {
        setDisplayDate(new Date(year, month - 1, 1));
    };

    const handleNextMonth = () => {
        setDisplayDate(new Date(year, month + 1, 1));
    };

    const activeMonthStr = String(month + 1).padStart(2, '0');

    const days = [];
    for (let i = 0; i < startingEmptyCells; i++) {
        days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
    }

    for (let d = 1; d <= daysInMonth; d++) {
        const dayStr = String(d).padStart(2, '0');
        const fullDateStr = `${year}-${activeMonthStr}-${dayStr}`;
        const hasPost = activeDates.has(fullDateStr);

        days.push(
            <div
                key={d}
                className={`calendar-day ${hasPost ? 'has-post' : ''}`}
                onClick={() => hasPost && onDateClick(fullDateStr)}
            >
                <span className="day-number">{d}</span>
            </div>
        );
    }

    const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    return (
        <div className="calendar-container">
            <div className="calendar-header">
                <button onClick={handlePrevMonth}>&lt;</button>
                <div className="calendar-title">{year} / {activeMonthStr}</div>
                <button onClick={handleNextMonth}>&gt;</button>
            </div>
            <div className="calendar-grid">
                {weekDays.map(wd => (
                    <div key={wd} className="calendar-weekday">{wd}</div>
                ))}
                {days}
            </div>
        </div>
    );
};

export default Calendar;
