import { TextField } from '@mui/material';

export function DatePicker({ label, value, onChange, slotProps, ...rest }) {
    const handleChange = (e) => {
        const date = e.target.value ? new Date(e.target.value) : null;
        onChange(date);
    };

    const formatDate = (date) => {
        if (!date) return '';
        const d = new Date(date);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    return (
        <TextField
            type="date"
            label={label}
            value={formatDate(value)}
            onChange={handleChange}
            InputLabelProps={{ shrink: true }}
            {...slotProps?.textField}
            {...rest}
        />
    );
}

export function TimePicker({ label, value, onChange, slotProps, ...rest }) {
    const handleChange = (e) => {
        if (!e.target.value) {
            onChange(null);
            return;
        }
        const [hours, minutes] = e.target.value.split(':');
        const date = new Date();
        date.setHours(parseInt(hours), parseInt(minutes));
        onChange(date);
    };

    const formatTime = (date) => {
        if (!date) return '';
        const d = new Date(date);
        const hours = String(d.getHours()).padStart(2, '0');
        const minutes = String(d.getMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
    };

    return (
        <TextField
            type="time"
            label={label}
            value={formatTime(value)}
            onChange={handleChange}
            InputLabelProps={{ shrink: true }}
            {...slotProps?.textField}
            {...rest}
        />
    );
}

export function DateTimePicker({ label, value, onChange, slotProps, ...rest }) {
    const handleChange = (e) => {
        const date = e.target.value ? new Date(e.target.value) : null;
        onChange(date);
    };

    const formatDateTime = (date) => {
        if (!date) return '';
        const d = new Date(date);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const hours = String(d.getHours()).padStart(2, '0');
        const minutes = String(d.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    };

    return (
        <TextField
            type="datetime-local"
            label={label}
            value={formatDateTime(value)}
            onChange={handleChange}
            InputLabelProps={{ shrink: true }}
            {...slotProps?.textField}
            {...rest}
        />
    );
}

// Mock LocalizationProvider that just renders children
export function LocalizationProvider({ children }) {
    return <>{children}</>;
}
