import { parseTimeTo24Hour, to_min } from '../src/utils/dateTimeHelper';
import { to_min as calendarToMin } from '../src/Screens/CalendarScreen';
import NotificationService from '../src/services/NotificationService';

// Mock dependencies required when importing CalendarScreen
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

jest.mock('react-native-toast-message', () => ({
  show: jest.fn(),
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Icon');

jest.mock('react-native-modal-datetime-picker', () => 'DateTimePickerModal');

jest.mock('../src/storage/appointments', () => ({
  addAppointment: jest.fn(),
  deleteAppointment: jest.fn(),
  getAppointments: jest.fn(),
  updateAppointment: jest.fn(),
}));

// Mock Notifee
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    createChannel: jest.fn().mockResolvedValue('baby-nest-v2'),
    displayNotification: jest.fn().mockResolvedValue('notif-id'),
    createTriggerNotification: jest.fn().mockResolvedValue('trigger-id'),
    requestPermission: jest.fn().mockResolvedValue({}),
    getNotificationSettings: jest.fn().mockResolvedValue({
      android: { alarm: 1 },
    }),
    openAlarmPermissionSettings: jest.fn(),
  },
  TriggerType: {
    TIMESTAMP: 0,
  },
  AndroidImportance: {
    HIGH: 4,
  },
  AndroidNotificationSetting: {
    ENABLED: 1,
  },
}));

describe('parseTimeTo24Hour in dateTimeHelper', () => {
  it('parses 12-hour AM times correctly', () => {
    expect(parseTimeTo24Hour('09:00 AM')).toEqual({ hours: 9, minutes: 0 });
    expect(parseTimeTo24Hour('9:30 am')).toEqual({ hours: 9, minutes: 30 });
    expect(parseTimeTo24Hour('12:00 AM')).toEqual({ hours: 0, minutes: 0 }); // midnight
    expect(parseTimeTo24Hour('12:45 AM')).toEqual({ hours: 0, minutes: 45 });
  });

  it('parses 12-hour PM times correctly', () => {
    expect(parseTimeTo24Hour('02:00 PM')).toEqual({ hours: 14, minutes: 0 });
    expect(parseTimeTo24Hour('2:30 pm')).toEqual({ hours: 14, minutes: 30 });
    expect(parseTimeTo24Hour('12:00 PM')).toEqual({ hours: 12, minutes: 0 }); // noon
    expect(parseTimeTo24Hour('12:15 PM')).toEqual({ hours: 12, minutes: 15 });
    expect(parseTimeTo24Hour('11:59 PM')).toEqual({ hours: 23, minutes: 59 });
  });

  it('parses 24-hour times correctly', () => {
    expect(parseTimeTo24Hour('00:00')).toEqual({ hours: 0, minutes: 0 });
    expect(parseTimeTo24Hour('09:00')).toEqual({ hours: 9, minutes: 0 });
    expect(parseTimeTo24Hour('14:30')).toEqual({ hours: 14, minutes: 30 });
    expect(parseTimeTo24Hour('23:59')).toEqual({ hours: 23, minutes: 59 });
  });

  it('returns null for invalid time inputs', () => {
    expect(parseTimeTo24Hour(null)).toBeNull();
    expect(parseTimeTo24Hour(undefined)).toBeNull();
    expect(parseTimeTo24Hour('')).toBeNull();
    expect(parseTimeTo24Hour('invalid')).toBeNull();
    expect(parseTimeTo24Hour('25:00')).toBeNull();
    expect(parseTimeTo24Hour('13:00 PM')).toBeNull();
    expect(parseTimeTo24Hour('12:60 AM')).toBeNull();
    expect(parseTimeTo24Hour('09:65')).toBeNull();
  });
});

describe('to_min in dateTimeHelper and CalendarScreen', () => {
  it('converts 12-hour AM times to total minutes', () => {
    expect(to_min('09:00 AM')).toBe(540);
    expect(to_min('09:30 am')).toBe(570);
    expect(to_min('12:00 AM')).toBe(0);
    expect(to_min('12:15 AM')).toBe(15);
  });

  it('converts 12-hour PM times to total minutes and avoids morning overlap', () => {
    // 2:00 PM must be 14 * 60 = 840, not 120 (2:00 AM)
    expect(to_min('02:00 PM')).toBe(840);
    expect(to_min('02:30 pm')).toBe(870);
    expect(to_min('12:00 PM')).toBe(720); // noon
    expect(to_min('11:30 PM')).toBe(1410);
  });

  it('converts 24-hour times to total minutes', () => {
    expect(to_min('00:00')).toBe(0);
    expect(to_min('09:00')).toBe(540);
    expect(to_min('14:30')).toBe(870);
    expect(to_min('23:45')).toBe(1425);
  });

  it('gracefully handles missing or invalid inputs without throwing', () => {
    expect(to_min('')).toBe(0);
    expect(to_min(null)).toBe(0);
    expect(to_min(undefined)).toBe(0);
    expect(to_min('invalid')).toBe(0);
  });

  it('CalendarScreen re-exports to_min matching dateTimeHelper', () => {
    expect(calendarToMin).toBe(to_min);
  });
});

describe('NotificationService scheduleAppointmentReminder', () => {
  const notifee = require('@notifee/react-native').default;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('successfully schedules reminder for 12-hour AM appointment time', async () => {
    await NotificationService.scheduleAppointmentReminder(
      'Morning Ultrasound',
      'First trimester scan',
      '2099-05-10',
      '09:30 AM',
      101,
    );

    expect(notifee.createTriggerNotification).toHaveBeenCalledTimes(1);
    const callArgs = notifee.createTriggerNotification.mock.calls[0][0];
    expect(callArgs.id).toBe('101');
    expect(callArgs.title).toContain('Morning Ultrasound');
  });

  it('successfully schedules reminder for 12-hour PM appointment time', async () => {
    await NotificationService.scheduleAppointmentReminder(
      'Afternoon Checkup',
      'Routine vitals',
      '2099-05-10',
      '02:30 PM',
      102,
    );

    expect(notifee.createTriggerNotification).toHaveBeenCalledTimes(1);
    const callArgs = notifee.createTriggerNotification.mock.calls[0][0];
    expect(callArgs.id).toBe('102');
    expect(callArgs.title).toContain('Afternoon Checkup');
  });

  it('successfully schedules reminder for 24-hour appointment time', async () => {
    await NotificationService.scheduleAppointmentReminder(
      'Blood Test',
      'Fasting required',
      '2099-05-10',
      '14:15',
      103,
    );

    expect(notifee.createTriggerNotification).toHaveBeenCalledTimes(1);
    const callArgs = notifee.createTriggerNotification.mock.calls[0][0];
    expect(callArgs.id).toBe('103');
  });

  it('rejects scheduling when time format is invalid', async () => {
    await NotificationService.scheduleAppointmentReminder(
      'Invalid Test',
      '',
      '2099-05-10',
      'invalid-time',
      104,
    );

    expect(notifee.createTriggerNotification).not.toHaveBeenCalled();
  });
});
