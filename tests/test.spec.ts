import { test, expect, vi, beforeEach, afterEach } from 'vitest'
import { qrono } from '../src/qrono.js'
import MockDate from 'mockdate'

// America/Sao_Paulo
//   spring forward (gap)  : 2018-11-03 24:00 → 2018-11-04 01:00  (-03:00 → -02:00)
//                           local 2018-11-04 00:00–00:59 does not exist
//   fall back   (overlap) : 2019-02-16 24:00 → 2019-02-16 23:00  (-02:00 → -03:00)
//                           local 2019-02-16 23:00–23:59 occurs twice
const defaultZone = 'America/Sao_Paulo'
process.env.TZ = defaultZone

beforeEach(() => {
  MockDate.set(new Date())
  qrono.context({ localtime: false, disambiguation: 'earlier' })
})

afterEach(() => {
  MockDate.reset()
})

function withTimeZone(zone: string, run: () => void) {
  process.env.TZ = zone
  try {
    run()
  } finally {
    process.env.TZ = defaultZone
  }
}

function dateText(date?: Date | number | string): string {
  const dateObject =
    date === undefined
      ? new Date()
      : date instanceof Date
        ? new Date(date.getTime())
        : new Date(date)
  return dateObject.toISOString()
}

// ---------------------------------------------------------------------------
// Static / Construction / Accessor
// ---------------------------------------------------------------------------

test('Static', () => {
  expect(qrono.context({ localtime: true }).context().localtime).toBe(true)
  expect(qrono.context({ localtime: false }).context().localtime).toBe(false)
  expect(qrono.monday).toBe(1)
  expect(qrono.tuesday).toBe(2)
  expect(qrono.wednesday).toBe(3)
  expect(qrono.thursday).toBe(4)
  expect(qrono.friday).toBe(5)
  expect(qrono.saturday).toBe(6)
  expect(qrono.sunday).toBe(7)
})

test('toString', () => {
  expect(qrono().toString()).toBe(dateText())
})

test('Construction', () => {
  expect(qrono().valueOf()).toBe(Date.now())
  expect(+qrono()).toBe(Date.now())
  expect(qrono(new Date()).toString()).toBe(dateText())
  expect(qrono(qrono(2020, 10)).toString()).toBe(dateText(Date.UTC(2020, 9)))
  expect(qrono({ year: 10, month: 1, day: 2 }).month(2).toString()).toBe(
    '0010-02-02T00:00:00.000Z'
  )
})

test('Construction from string', () => {
  const cases: [string, string][] = [
    ['2021-09-30T12:34:56.789Z', '2021-09-30T12:34:56.789Z'],
    ['2021-09-30T12:34:56.7Z', '2021-09-30T12:34:56.7Z'],
    ['2021-09-30T12:00', '2021-09-30T12:00:00Z'],
    ['2021-09-30', '2021-09-30Z'],
    ['2021-09', '2021-09Z'],
    ['2021', '2021Z'],
  ]
  for (const [input, expected] of cases) {
    expect(qrono(input).toString()).toBe(dateText(expected))
  }
})

test('Construction from number', () => {
  expect(qrono(Date.now()).toString()).toBe(dateText(Date.now()))
  const cases: [number[], number[]][] = [
    [
      [2021, 12, 31, 12, 34, 56, 987],
      [2021, 11, 31, 12, 34, 56, 987],
    ],
    [
      [2021, 12],
      [2021, 11, 1, 0, 0, 0, 0],
    ],
  ]
  for (const [input, utc] of cases) {
    expect(qrono(...input).toString()).toBe(
      dateText(Date.UTC(...(utc as [number, ...number[]])))
    )
    // Array form means the same fields.
    expect(
      qrono(
        input as
          | [number, number]
          | [number, number, number, number, number, number, number]
      ).toString()
    ).toBe(dateText(Date.UTC(...(utc as [number, ...number[]]))))
  }
  // A single number is epoch milliseconds, so [2021] alone is array-only.
  expect(qrono([2021]).toString()).toBe(dateText(Date.UTC(2021, 0)))
})

test('Accessor', () => {
  expect(
    qrono().context({ localtime: true, disambiguation: 'later' }).context()
  ).toEqual({ localtime: true, disambiguation: 'later' })
  expect(qrono().nativeDate().toISOString()).toBe(dateText())
  expect(qrono().offset()).toBe(0)
  expect(qrono().context({ localtime: true }).context().localtime).toBe(true)
  expect(
    qrono().context({ disambiguation: 'later' }).context().disambiguation
  ).toBe('later')
  expect(
    qrono().context({ disambiguation: 'earlier' }).context().disambiguation
  ).toBe('earlier')
  expect(
    qrono().context({ disambiguation: 'compatible' }).context().disambiguation
  ).toBe('compatible')
  expect(
    qrono().context({ disambiguation: 'reject' }).context().disambiguation
  ).toBe('reject')
  expect(qrono().valid()).toBe(true)
  expect(+qrono()).toBe(qrono().valueOf())
  const value = {
    year: 2021,
    month: 9,
    day: 30,
    hour: 12,
    minute: 34,
    second: 56,
    millisecond: 789,
  }
  expect(qrono(value).toObject()).toEqual(value)
  expect(qrono(value).toArray()).toEqual([2021, 9, 30, 12, 34, 56, 789])
  expect(qrono().toDate()).toEqual(qrono.date())
  expect(
    qrono().context({ localtime: true }).context({ localtime: false }).context()
      .localtime
  ).toBe(false)
  expect(
    qrono().context({ localtime: false }).context({ localtime: true }).context()
      .localtime
  ).toBe(true)
})

test('Context fields set to undefined count as omitted', () => {
  // Per instance: the default context stays in effect.
  qrono.context({ localtime: true, disambiguation: 'later' })
  const time = qrono(
    { localtime: undefined, disambiguation: undefined },
    '2021-09-30 12:34'
  )
  expect(time.context()).toEqual({ localtime: true, disambiguation: 'later' })
  expect(time.context({ localtime: undefined }).context()).toEqual({
    localtime: true,
    disambiguation: 'later',
  })
  // false is a value, not an omission.
  expect(time.context({ localtime: false }).context().localtime).toBe(false)

  // Default context: undefined does not overwrite the current values.
  qrono.context({ localtime: undefined, disambiguation: undefined })
  expect(qrono.context()).toEqual({ localtime: true, disambiguation: 'later' })
})

test('Start of units on an invalid date stay invalid', () => {
  const invalid = new Date(NaN)
  for (const localtime of [true, false]) {
    for (const disambiguation of ['compatible', 'reject'] as const) {
      const time = qrono({ localtime, disambiguation }, invalid)
      expect(time.startOfYear().valid()).toBe(false)
      expect(time.startOfMonth().valid()).toBe(false)
      expect(time.startOfDay().valid()).toBe(false)
      expect(time.startOfHour().valid()).toBe(false)
      expect(time.startOfMinute().valid()).toBe(false)
      expect(time.startOfSecond().valid()).toBe(false)
      expect(time.toDate().valid()).toBe(false)
    }
  }
  expect(qrono.date(invalid).valid()).toBe(false)
})

test('Undefined fields are ignored', () => {
  const time = qrono('2024-01-15T12:00')
  expect(+qrono({ year: 2024, month: undefined })).toBe(+qrono('2024-01-01'))
  expect(+time.clone({ day: undefined })).toBe(+time)
  expect(+time.plus({ day: 1, hour: undefined })).toBe(+time.day(16))
})

test('A fraction of a day count is rounded down', () => {
  const date = qrono.date('2024-01-15')
  expect(qrono.date(1.5).toString()).toBe('1970-01-02')
  expect(date.plus(1.5).toString()).toBe('2024-01-16')
  expect(date.minus(1.5).toString()).toBe('2024-01-13')
})

test('Getters of an invalid date', () => {
  for (const localtime of [true, false]) {
    const time = qrono({ localtime }, new Date(NaN))
    for (const target of [time, time.toDate()]) {
      expect(target.valueOf()).toBe(NaN)
      expect(target.year()).toBe(NaN)
      expect(target.dayOfWeek()).toBe(NaN)
      expect(target.dayOfYear()).toBe(NaN)
      expect(target.weekOfYear()).toBe(NaN)
      expect(target.yearOfWeek()).toBe(NaN)
      expect(target.weeksInYear()).toBe(NaN)
      expect(target.daysInMonth()).toBe(NaN)
      expect(target.daysInYear()).toBe(NaN)
      expect(target.minutesInDay()).toBe(NaN)
      expect(target.isLeapYear()).toBe(false)
      expect(target.hasOffsetChangeInDay()).toBe(false)
      expect(target.hasOffsetChangeInYear()).toBe(false)
      expect(target.toString()).toBe('Invalid Date')
      expect(target.plus(1).valid()).toBe(false)
      expect(target.minus(1).valid()).toBe(false)
      expect(target.plus({ day: 1 }).valid()).toBe(false)
    }
    expect(time.offset()).toBe(NaN)
  }
  const invalidDate = qrono.date(new Date(NaN))
  expect(invalidDate.endOfMonth().valid()).toBe(false)
  expect(invalidDate.endOfYear().valid()).toBe(false)
})

test('An invalid date is in no DST', () => {
  const time = qrono({ localtime: true }, new Date(NaN))
  expect(time.isInDst()).toBe(false)
  expect(time.hasOffsetChangeInYear()).toBe(false)
})

test('Parse fractional seconds shorter than three digits', () => {
  // Fractions are decimal digits of a second: '.5' is 500 ms, not 5 ms.
  expect(qrono('2021-09-30 12:34:56.5').millisecond()).toBe(500)
  expect(qrono('2021-09-30 12:34:56.05').millisecond()).toBe(50)
  expect(qrono('2021-09-30 12:34:56.50').millisecond()).toBe(500)
  expect(qrono('2021-09-30T12:34:56.5').millisecond()).toBe(500)
  expect(
    qrono({ localtime: true }, '2021-09-30 12:34:56.5').millisecond()
  ).toBe(500)
  // Same result as with an explicit offset, which Date parses natively.
  expect(qrono('2021-09-30T12:34:56.5').valueOf()).toBe(
    qrono('2021-09-30T12:34:56.5Z').valueOf()
  )
})

// ---------------------------------------------------------------------------
// Getter (UTC)
// ---------------------------------------------------------------------------

test('Getter', () => {
  const time = qrono('2021-09-30 12:34:56.789')
  const getters: [
    (
      | 'year'
      | 'month'
      | 'day'
      | 'hour'
      | 'minute'
      | 'second'
      | 'millisecond'
      | 'dayOfWeek'
      | 'dayOfYear'
    ),
    number,
  ][] = [
    ['year', 2021],
    ['month', 9],
    ['day', 30],
    ['hour', 12],
    ['minute', 34],
    ['second', 56],
    ['millisecond', 789],
    ['dayOfWeek', qrono.thursday],
    ['dayOfYear', 273],
  ]
  for (const [name, expected] of getters) {
    expect(time[name]()).toBe(expected)
  }
  const starts: [
    (
      | 'startOfYear'
      | 'startOfMonth'
      | 'startOfDay'
      | 'startOfHour'
      | 'startOfMinute'
      | 'startOfSecond'
    ),
    number[],
  ][] = [
    ['startOfYear', [2021, 1, 1, 0, 0, 0, 0]],
    ['startOfMonth', [2021, 9, 1, 0, 0, 0, 0]],
    ['startOfDay', [2021, 9, 30, 0, 0, 0, 0]],
    ['startOfHour', [2021, 9, 30, 12, 0, 0, 0]],
    ['startOfMinute', [2021, 9, 30, 12, 34, 0, 0]],
    ['startOfSecond', [2021, 9, 30, 12, 34, 56, 0]],
  ]
  for (const [name, expected] of starts) {
    expect(time[name]().toArray()).toEqual(expected)
  }
  const weekCases: [
    [number, number, number?],
    'weekOfYear' | 'yearOfWeek' | 'isLeapYear',
    number | boolean,
  ][] = [
    [[2025, 12, 28], 'weekOfYear', 52],
    [[2025, 12, 29], 'weekOfYear', 1],
    [[2026, 1, 5], 'weekOfYear', 2],
    [[2025, 12, 28], 'yearOfWeek', 2025],
    [[2025, 12, 29], 'yearOfWeek', 2026],
    [[2040, 1], 'isLeapYear', true],
    [[2041, 1], 'isLeapYear', false],
  ]
  for (const [input, name, expected] of weekCases) {
    expect(qrono(...input)[name]()).toBe(expected)
  }
  const monthCases: [
    string,
    'daysInMonth' | 'daysInYear' | 'weeksInYear',
    number,
  ][] = [
    ['1950-05-07 00:00:00.000', 'daysInMonth', 31],
    ['1950-02-07 00:00:00.000', 'daysInMonth', 28],
    ['1950-02-07 00:00:00.000', 'daysInYear', 365],
    ['1952-02-07 00:00:00.000', 'daysInYear', 366],
    ['1950-02-07 00:00:00.000', 'weeksInYear', 52],
    ['1953-02-07 00:00:00.000', 'weeksInYear', 53],
  ]
  for (const [input, name, expected] of monthCases) {
    expect(qrono(input)[name]()).toBe(expected)
  }
})

// ---------------------------------------------------------------------------
// Localtime getter (DST-independent baseline)
// ---------------------------------------------------------------------------

test('Localtime basic getter', () => {
  const time = qrono({ localtime: true }, '2021-09-30 12:34:56.789')
  // Same fields as the UTC getter above: localtime only changes the zone.
  const getters: [
    (
      | 'year'
      | 'month'
      | 'day'
      | 'hour'
      | 'minute'
      | 'second'
      | 'millisecond'
      | 'dayOfWeek'
      | 'dayOfYear'
    ),
    number,
  ][] = [
    ['year', 2021],
    ['month', 9],
    ['day', 30],
    ['hour', 12],
    ['minute', 34],
    ['second', 56],
    ['millisecond', 789],
    ['dayOfWeek', qrono.thursday],
    ['dayOfYear', 273],
  ]
  for (const [name, expected] of getters) {
    expect(time[name]()).toBe(expected)
  }
  const starts: [
    (
      | 'startOfYear'
      | 'startOfMonth'
      | 'startOfDay'
      | 'startOfHour'
      | 'startOfMinute'
      | 'startOfSecond'
    ),
    number[],
  ][] = [
    ['startOfYear', [2021, 1, 1, 0, 0, 0, 0]],
    ['startOfMonth', [2021, 9, 1, 0, 0, 0, 0]],
    ['startOfDay', [2021, 9, 30, 0, 0, 0, 0]],
    ['startOfHour', [2021, 9, 30, 12, 0, 0, 0]],
    ['startOfMinute', [2021, 9, 30, 12, 34, 0, 0]],
    ['startOfSecond', [2021, 9, 30, 12, 34, 56, 0]],
  ]
  for (const [name, expected] of starts) {
    expect(time[name]().toArray()).toEqual(expected)
  }
})

// ---------------------------------------------------------------------------
// Calculation and comparison (DST-independent baseline)
// ---------------------------------------------------------------------------

test('Calculation and comparison', () => {
  expect(qrono(2020, 2, 29).plus({ year: 1 }).toString()).toBe(
    '2021-02-28T00:00:00.000Z'
  )
  expect(qrono(2021, 12, 31).plus({ day: 1 }).toString()).toBe(
    '2022-01-01T00:00:00.000Z'
  )
  expect(qrono(2021, 12, 31).minus({ millisecond: 1 }).toString()).toBe(
    '2021-12-30T23:59:59.999Z'
  )
  expect(qrono(2021, 12, 31).minus({ month: 1 }).toString()).toBe(
    '2021-11-30T00:00:00.000Z'
  )
  expect(qrono(2024, 12, 31).plus({ month: 18 }).toString()).toBe(
    '2026-06-30T00:00:00.000Z'
  )
  expect(qrono(2024, 3, 31).minus({ month: 13 }).toString()).toBe(
    '2023-02-28T00:00:00.000Z'
  )
  expect(qrono.date(2024, 12, 31).minus({ month: 18 }).toString()).toBe(
    '2023-06-30'
  )
  expect(qrono().isSame(qrono())).toBe(true)
  expect(qrono().isSame(new Date())).toBe(true)
  expect(qrono().isSame(Date.now())).toBe(true)
  expect(qrono(1234, 12, 31).isSame(qrono())).toBe(false)
  const base = qrono(2021, 9, 30)
  const comparisons: [
    'isBefore' | 'isAfter' | 'isSameOrBefore' | 'isSameOrAfter',
    ReturnType<typeof qrono>,
    boolean,
  ][] = [
    ['isBefore', qrono(2021, 10, 1), true],
    ['isBefore', qrono(2021, 9, 30), false],
    ['isAfter', qrono(2021, 9, 29), true],
    ['isAfter', qrono(2021, 9, 30), false],
    ['isSameOrBefore', qrono(2021, 9, 30), true],
    ['isSameOrBefore', qrono(2021, 10, 1), true],
    ['isSameOrBefore', qrono(2021, 9, 29), false],
    ['isSameOrAfter', qrono(2021, 9, 30), true],
    ['isSameOrAfter', qrono(2021, 9, 29), true],
    ['isSameOrAfter', qrono(2021, 10, 1), false],
  ]
  for (const [name, other, expected] of comparisons) {
    expect(base[name](other)).toBe(expected)
  }
  const between: [
    ReturnType<typeof qrono>,
    ReturnType<typeof qrono>,
    ReturnType<typeof qrono>,
    boolean,
  ][] = [
    [base, qrono(2021, 9, 29), qrono(2021, 10, 1), true],
    [base, qrono(2021, 9, 30), qrono(2021, 9, 30), true],
    [qrono(2021, 10, 1), qrono(2021, 9, 29), qrono(2021, 9, 30), false],
  ]
  for (const [target, from, to, expected] of between) {
    expect(target.isBetween(from, to)).toBe(expected)
  }

  const plusByArray = qrono('2024-01-01T00:00:00.000Z').plus([0, 1, 1, 4])
  expect(plusByArray.valid()).toBe(true)
  expect(plusByArray.toString()).toBe('2024-02-02T04:00:00.000Z')

  const minusByArray = qrono('2024-01-01T12:00:00.000Z').minus([0, 0, 0, 6])
  expect(minusByArray.valid()).toBe(true)
  expect(minusByArray.toString()).toBe('2024-01-01T06:00:00.000Z')
})

test('Qrono — plus/minus with numbers', () => {
  const time = qrono('2024-01-15T12:00:00.000Z')

  // milliseconds
  expect(time.plus(15 * 60 * 1000).toString()).toBe('2024-01-15T12:15:00.000Z')
  expect(time.minus(15 * 60 * 1000).toString()).toBe('2024-01-15T11:45:00.000Z')

  // omitted fields count as 0
  expect(time.plus(1, 2).toString()).toBe('2025-03-15T12:00:00.000Z')
  expect(time.minus([1, 2]).toString()).toBe('2022-11-15T12:00:00.000Z')
})

test('QronoDate — plus/minus with numbers', () => {
  const date = qrono.date('2024-01-15')

  // days
  expect(date.plus(2).toString()).toBe('2024-01-17')
  expect(date.minus(2).toString()).toBe('2024-01-13')

  // year, month and day
  expect(date.plus(1, 2, 3).toString()).toBe('2025-03-18')
  expect(date.minus([1, 2, 3]).toString()).toBe('2022-11-12')

  // omitted fields count as 0
  expect(date.plus(1, 2).toString()).toBe('2025-03-15')
  expect(date.minus([1, 2]).toString()).toBe('2022-11-15')
})

// ---------------------------------------------------------------------------
// plus / minus — argument counts and signs
// ---------------------------------------------------------------------------

test('Qrono — plus/minus argument counts and signs', () => {
  const time = qrono('2024-01-15T12:00:00.000Z')
  // One numeric argument is milliseconds; two or more are
  // year, month, day, hour, minute, second, millisecond.
  // Array form always means fields, even with one element.
  const cases: ['plus' | 'minus', (number | number[])[], string][] = [
    ['plus', [0], '2024-01-15T12:00:00.000Z'],
    ['minus', [0], '2024-01-15T12:00:00.000Z'],
    ['plus', [-15 * 60 * 1000], '2024-01-15T11:45:00.000Z'],
    ['minus', [-15 * 60 * 1000], '2024-01-15T12:15:00.000Z'],
    ['plus', [1, -2], '2024-11-15T12:00:00.000Z'],
    ['minus', [1, -2], '2023-03-15T12:00:00.000Z'],
    ['plus', [0, 0], '2024-01-15T12:00:00.000Z'],
    ['minus', [-1, -2], '2025-03-15T12:00:00.000Z'],
    ['plus', [1, 2, -3], '2025-03-12T12:00:00.000Z'],
    ['minus', [1, 2, -3], '2022-11-18T12:00:00.000Z'],
    ['plus', [-1, -2, -3], '2022-11-12T12:00:00.000Z'],
    ['minus', [-1, -2, -3], '2025-03-18T12:00:00.000Z'],
    ['plus', [0, 0, 0, 1, 2, 3, 4], '2024-01-15T13:02:03.004Z'],
    ['minus', [0, 0, 0, 1, 2, 3, 4], '2024-01-15T10:57:56.996Z'],
    ['plus', [[1]], '2025-01-15T12:00:00.000Z'],
    ['minus', [[1]], '2023-01-15T12:00:00.000Z'],
    ['plus', [[0]], '2024-01-15T12:00:00.000Z'],
    ['plus', [[-1, -2]], '2022-11-15T12:00:00.000Z'],
    ['minus', [[-1, -2, -3]], '2025-03-18T12:00:00.000Z'],
    ['plus', [[0, 0, 0, 0, 0, 0, -1]], '2024-01-15T11:59:59.999Z'],
  ]
  for (const [name, args, expected] of cases) {
    expect(time[name](...(args as [number])).toString()).toBe(expected)
  }
})

test('QronoDate — plus/minus argument counts and signs', () => {
  const date = qrono.date('2024-01-15')
  // One numeric argument is days; two or three are year, month, day.
  const cases: ['plus' | 'minus', (number | number[])[], string][] = [
    ['plus', [0], '2024-01-15'],
    ['minus', [0], '2024-01-15'],
    ['plus', [-2], '2024-01-13'],
    ['minus', [-2], '2024-01-17'],
    ['plus', [1, -2], '2024-11-15'],
    ['minus', [1, -2], '2023-03-15'],
    ['plus', [0, 0], '2024-01-15'],
    ['minus', [-1, -2], '2025-03-15'],
    ['plus', [1, 2, -3], '2025-03-12'],
    ['minus', [1, 2, -3], '2022-11-18'],
    ['plus', [-1, -2, -3], '2022-11-12'],
    ['minus', [-1, -2, -3], '2025-03-18'],
    ['plus', [[0]], '2024-01-15'],
    ['plus', [[-2]], '2022-01-15'],
    ['minus', [[-2]], '2026-01-15'],
    ['plus', [[1, -2, 3]], '2024-11-18'],
    ['minus', [[1, -2, 3]], '2023-03-12'],
  ]
  for (const [name, args, expected] of cases) {
    expect(date[name](...(args as [number])).toString()).toBe(expected)
  }
})

test('plus/minus crossing unit boundaries', () => {
  // Each unit crossed in both directions, plus month-end and leap-year
  // clamping. Object form, so the unit under test is explicit.
  const cases: [string, 'plus' | 'minus', object, string][] = [
    // year
    [
      '2020-02-29T00:00:00.000Z',
      'plus',
      { year: 1 },
      '2021-02-28T00:00:00.000Z',
    ],
    [
      '2020-02-29T00:00:00.000Z',
      'minus',
      { year: 1 },
      '2019-02-28T00:00:00.000Z',
    ],
    [
      '2021-12-31T00:00:00.000Z',
      'plus',
      { year: 1 },
      '2022-12-31T00:00:00.000Z',
    ],
    [
      '2021-01-01T00:00:00.000Z',
      'minus',
      { year: 1 },
      '2020-01-01T00:00:00.000Z',
    ],
    // month, including month-end clamping
    [
      '2024-01-31T00:00:00.000Z',
      'plus',
      { month: 1 },
      '2024-02-29T00:00:00.000Z',
    ],
    [
      '2024-03-31T00:00:00.000Z',
      'minus',
      { month: 1 },
      '2024-02-29T00:00:00.000Z',
    ],
    [
      '2023-01-31T00:00:00.000Z',
      'plus',
      { month: 1 },
      '2023-02-28T00:00:00.000Z',
    ],
    [
      '2024-01-31T00:00:00.000Z',
      'minus',
      { month: 1 },
      '2023-12-31T00:00:00.000Z',
    ],
    [
      '2024-12-15T00:00:00.000Z',
      'plus',
      { month: 1 },
      '2025-01-15T00:00:00.000Z',
    ],
    [
      '2024-01-15T00:00:00.000Z',
      'minus',
      { month: 1 },
      '2023-12-15T00:00:00.000Z',
    ],
    // day
    [
      '2024-02-28T00:00:00.000Z',
      'plus',
      { day: 1 },
      '2024-02-29T00:00:00.000Z',
    ],
    [
      '2023-02-28T00:00:00.000Z',
      'plus',
      { day: 1 },
      '2023-03-01T00:00:00.000Z',
    ],
    [
      '2024-03-01T00:00:00.000Z',
      'minus',
      { day: 1 },
      '2024-02-29T00:00:00.000Z',
    ],
    [
      '2024-01-01T00:00:00.000Z',
      'minus',
      { day: 1 },
      '2023-12-31T00:00:00.000Z',
    ],
    // hour
    [
      '2024-01-15T23:00:00.000Z',
      'plus',
      { hour: 1 },
      '2024-01-16T00:00:00.000Z',
    ],
    [
      '2024-01-15T00:00:00.000Z',
      'minus',
      { hour: 1 },
      '2024-01-14T23:00:00.000Z',
    ],
    // minute
    [
      '2024-01-15T12:59:00.000Z',
      'plus',
      { minute: 1 },
      '2024-01-15T13:00:00.000Z',
    ],
    [
      '2024-01-15T12:00:00.000Z',
      'minus',
      { minute: 1 },
      '2024-01-15T11:59:00.000Z',
    ],
    // second
    [
      '2024-01-15T12:00:59.000Z',
      'plus',
      { second: 1 },
      '2024-01-15T12:01:00.000Z',
    ],
    [
      '2024-01-15T12:01:00.000Z',
      'minus',
      { second: 1 },
      '2024-01-15T12:00:59.000Z',
    ],
    // millisecond
    [
      '2024-01-15T12:00:00.999Z',
      'plus',
      { millisecond: 1 },
      '2024-01-15T12:00:01.000Z',
    ],
    [
      '2024-01-15T12:00:01.000Z',
      'minus',
      { millisecond: 1 },
      '2024-01-15T12:00:00.999Z',
    ],
    // negative amounts through plus, and vice versa
    [
      '2024-01-15T12:00:00.000Z',
      'plus',
      { day: -1 },
      '2024-01-14T12:00:00.000Z',
    ],
    [
      '2024-01-15T12:00:00.000Z',
      'minus',
      { day: -1 },
      '2024-01-16T12:00:00.000Z',
    ],
    [
      '2024-01-15T12:00:00.000Z',
      'plus',
      { month: -1 },
      '2023-12-15T12:00:00.000Z',
    ],
    [
      '2024-01-15T12:00:00.000Z',
      'minus',
      { month: -1 },
      '2024-02-15T12:00:00.000Z',
    ],
  ]
  for (const [input, name, amount, expected] of cases) {
    expect(qrono(input)[name](amount).toString()).toBe(expected)
  }
})

test('Parse fractional seconds of one to four digits', () => {
  // The fraction is decimal digits of a second, truncated to milliseconds:
  // '.1' is 100 ms and '.1234' is 123 ms, with or without an offset.
  const fractions: [string, number][] = [
    ['1', 100],
    ['12', 120],
    ['123', 123],
    ['1234', 123],
    ['0001', 0],
    ['9999', 999],
  ]
  for (const [fraction, expected] of fractions) {
    expect(qrono(`2021-09-30T12:34:56.${fraction}`).millisecond()).toBe(
      expected
    )
    expect(qrono(`2021-09-30T12:34:56.${fraction}Z`).millisecond()).toBe(
      expected
    )
    expect(qrono(`2021-09-30T12:34:56.${fraction}+09:00`).millisecond()).toBe(
      expected
    )
    expect(
      qrono(
        { localtime: true },
        `2021-09-30 12:34:56.${fraction}`
      ).millisecond()
    ).toBe(expected)
  }
})

// ---------------------------------------------------------------------------
// Daylight saving time (localtime mode)
// ---------------------------------------------------------------------------
// Abbreviations used in test names:
//   GAP     = spring forward: 2018-11-04 local 00:00–00:59 does not exist
//   OVERLAP = fall back:      2019-02-16 local 23:00–23:59 occurs twice

test('Daylight saving time — hasOffsetChangeInYear / isInDst', () => {
  qrono.context({ localtime: true, disambiguation: 'later' })

  expect(qrono(2018, 1).hasOffsetChangeInYear()).toBe(true)
  expect(qrono(2020, 1).hasOffsetChangeInYear()).toBe(false) // DST was abolished in 2020

  // isInDst around GAP
  expect(qrono('2018-11-03 23:59:59.999').isInDst()).toBe(false) // just before: standard time
  expect(qrono('2018-11-04 01:00:00.000').isInDst()).toBe(true) // just after GAP: DST

  // isInDst around OVERLAP
  expect(qrono('2019-02-16 23:59:59.999').isInDst()).toBe(false) // second pass: standard time (disambiguation='later')
  expect(qrono('2019-02-17 00:00:00.000').isInDst()).toBe(false) // next day: standard time
  qrono.context({ disambiguation: 'earlier' })
  expect(qrono('2019-02-16 23:59:59.999').isInDst()).toBe(true) // first pass: DST
})

test('Daylight saving time — hasOffsetChangeInDay', () => {
  qrono.context({ localtime: true, disambiguation: 'earlier' })

  // GAP day
  expect(qrono('2018-11-03 23:59:59.999').hasOffsetChangeInDay()).toBe(false) // day before
  expect(qrono('2018-11-04 01:00:00.000').hasOffsetChangeInDay()).toBe(true) // GAP day
  expect(qrono('2018-11-05 00:00:00.000').hasOffsetChangeInDay()).toBe(false) // day after

  // OVERLAP day
  expect(qrono('2019-02-15 23:59:59.999').hasOffsetChangeInDay()).toBe(false) // day before
  expect(qrono('2019-02-16 23:59:59.999').hasOffsetChangeInDay()).toBe(true) // OVERLAP day
  expect(qrono('2019-02-17 00:00:00.000').hasOffsetChangeInDay()).toBe(false) // day after

  // QronoDate behaves the same
  expect(qrono.date('2018-11-03').hasOffsetChangeInDay()).toBe(false)
  expect(qrono.date('2018-11-04').hasOffsetChangeInDay()).toBe(true)
  expect(qrono.date('2019-02-15').hasOffsetChangeInDay()).toBe(false)
  expect(qrono.date('2019-02-16').hasOffsetChangeInDay()).toBe(true)
})

test('Daylight saving time — minutesInDay', () => {
  qrono.context({ localtime: true, disambiguation: 'earlier' })

  // GAP day is 60 min shorter (1380 min)
  expect(qrono('2018-11-03 23:59:59.999').minutesInDay()).toBe(1440) // day before
  expect(qrono('2018-11-04 01:00:00.000').minutesInDay()).toBe(1380) // GAP day
  expect(qrono('2018-11-04 23:59:59.999').minutesInDay()).toBe(1380) // GAP day end
  expect(qrono('2018-11-05 00:00:00.000').minutesInDay()).toBe(1440) // day after

  // OVERLAP day is 60 min longer (1500 min)
  expect(qrono('2019-02-15 23:59:59.999').minutesInDay()).toBe(1440) // day before
  expect(qrono('2019-02-16 00:00:00.000').minutesInDay()).toBe(1500) // OVERLAP day start
  expect(qrono('2019-02-16 23:59:59.999').minutesInDay()).toBe(1500) // OVERLAP day end
  expect(qrono('2019-02-17 00:00:00.000').minutesInDay()).toBe(1440) // day after

  // disambiguation does not affect minutesInDay (always uses 'compatible' internally)
  qrono.context({ disambiguation: 'later' })
  expect(qrono('2018-11-04 01:00:00.000').minutesInDay()).toBe(1380)
  expect(qrono('2019-02-16 23:59:59.999').minutesInDay()).toBe(1500)

  // QronoDate behaves the same
  qrono.context({ disambiguation: 'earlier' })
  expect(qrono.date('2018-11-03').minutesInDay()).toBe(1440)
  expect(qrono.date('2018-11-04').minutesInDay()).toBe(1380)
  expect(qrono.date('2019-02-16').minutesInDay()).toBe(1500)
})

test('Daylight saving time — toString / offset (GAP and OVERLAP)', () => {
  // GAP: local 2018-11-04 00:00–00:59 does not exist.
  //   later/compatible → forwarded to the DST side (-02:00)
  //   earlier → mapped to the standard side (-03:00)
  // OVERLAP: local 2019-02-16 23:00–23:59 occurs twice.
  //   earlier/compatible → the first pass, on the DST side (-02:00)
  //   later → the second pass, on the standard side (-03:00)
  const cases: ['later' | 'earlier' | 'compatible', string, string][] = [
    // disambiguation, input, expected
    ['later', '2018-11-03 23:59:59.999', '2018-11-03T23:59:59.999-03:00'],
    ['later', '2018-11-04 00:00:00.000', '2018-11-04T01:00:00.000-02:00'],
    ['later', '2018-11-04 00:30:00.000', '2018-11-04T01:30:00.000-02:00'],
    ['later', '2018-11-04 01:00:00.000', '2018-11-04T01:00:00.000-02:00'],
    ['compatible', '2018-11-03 23:59:59.999', '2018-11-03T23:59:59.999-03:00'],
    ['compatible', '2018-11-04 00:00:00.000', '2018-11-04T01:00:00.000-02:00'],
    ['compatible', '2018-11-04 00:30:00.000', '2018-11-04T01:30:00.000-02:00'],
    ['compatible', '2018-11-04 01:00:00.000', '2018-11-04T01:00:00.000-02:00'],
    ['earlier', '2018-11-03 23:59:59.999', '2018-11-03T23:59:59.999-03:00'],
    ['earlier', '2018-11-04 00:00:00.000', '2018-11-03T23:00:00.000-03:00'],
    ['earlier', '2018-11-04 00:30:00.000', '2018-11-03T23:30:00.000-03:00'],
    ['earlier', '2018-11-04 01:00:00.000', '2018-11-04T01:00:00.000-02:00'],
    ['later', '2019-02-16 23:00:00.000', '2019-02-16T23:00:00.000-03:00'],
    ['later', '2019-02-16 23:30:00.000', '2019-02-16T23:30:00.000-03:00'],
    ['later', '2019-02-16 23:59:59.999', '2019-02-16T23:59:59.999-03:00'],
    ['later', '2019-02-17 00:00:00.000', '2019-02-17T00:00:00.000-03:00'],
    ['earlier', '2019-02-16 23:00:00.000', '2019-02-16T23:00:00.000-02:00'],
    ['earlier', '2019-02-16 23:30:00.000', '2019-02-16T23:30:00.000-02:00'],
    ['earlier', '2019-02-16 23:59:59.999', '2019-02-16T23:59:59.999-02:00'],
    ['earlier', '2019-02-17 00:00:00.000', '2019-02-17T00:00:00.000-03:00'],
    ['compatible', '2019-02-16 23:00:00.000', '2019-02-16T23:00:00.000-02:00'],
    ['compatible', '2019-02-16 23:30:00.000', '2019-02-16T23:30:00.000-02:00'],
    ['compatible', '2019-02-16 23:59:59.999', '2019-02-16T23:59:59.999-02:00'],
    ['compatible', '2019-02-17 00:00:00.000', '2019-02-17T00:00:00.000-03:00'],
  ]
  for (const [disambiguation, input, expected] of cases) {
    qrono.context({ localtime: true, disambiguation })
    expect(qrono(input).toString()).toBe(expected)
  }
})

test('Daylight saving time — toString / offset (disambiguation=reject, GAP)', () => {
  // disambiguation='reject' → throws RangeError for times inside the GAP
  qrono.context({ localtime: true, disambiguation: 'reject' })

  // Times outside the gap are fine
  expect(qrono('2018-11-03 23:59:59.999').toString()).toBe(
    '2018-11-03T23:59:59.999-03:00'
  )
  expect(qrono('2018-11-04 01:00:00.000').toString()).toBe(
    '2018-11-04T01:00:00.000-02:00'
  )
  // Times inside the gap throw
  expect(() => qrono('2018-11-04 00:00:00.000')).toThrow(RangeError)
  expect(() => qrono('2018-11-04 00:30:00.000')).toThrow(RangeError)
})

test('Daylight saving time — toString / offset (disambiguation=reject, OVERLAP)', () => {
  // disambiguation='reject' → throws RangeError for times inside the OVERLAP
  qrono.context({ localtime: true, disambiguation: 'reject' })

  // Times outside the overlap are fine
  expect(qrono('2019-02-16 22:59:59.999').toString()).toBe(
    '2019-02-16T22:59:59.999-02:00'
  )
  expect(qrono('2019-02-17 00:00:00.000').toString()).toBe(
    '2019-02-17T00:00:00.000-03:00'
  )
  // Times inside the overlap throw
  expect(() => qrono('2019-02-16 23:00:00.000')).toThrow(RangeError)
  expect(() => qrono('2019-02-16 23:30:00.000')).toThrow(RangeError)
})

test('Daylight saving time — offset()', () => {
  qrono.context({ localtime: true, disambiguation: 'later' })

  // just before GAP: standard time UTC-3 → offset = -180
  expect(qrono('2018-11-03 23:59:59.999').offset()).toBe(-180)
  // inside GAP (disambiguation='later' → DST): UTC-2 → offset = -120
  expect(qrono('2018-11-04 00:30:00.000').offset()).toBe(-120)
  // inside OVERLAP (disambiguation='later' → standard): UTC-3 → offset = -180
  expect(qrono('2019-02-16 23:30:00.000').offset()).toBe(-180)
  // after OVERLAP: standard time UTC-3 → offset = -180
  expect(qrono('2019-02-17 00:00:00.000').offset()).toBe(-180)

  qrono.context({ disambiguation: 'earlier' })
  // inside GAP (disambiguation='earlier' → standard): UTC-3 → offset = -180
  expect(qrono('2018-11-04 00:30:00.000').offset()).toBe(-180)
  // inside OVERLAP (disambiguation='earlier' → DST): UTC-2 → offset = -120
  expect(qrono('2019-02-16 23:30:00.000').offset()).toBe(-120)
})

// ---------------------------------------------------------------------------
// startOfDay / startOfHour — interaction with GAP and OVERLAP
// ---------------------------------------------------------------------------

test('Daylight saving time — startOfDay on GAP day', () => {
  qrono.context({ localtime: true, disambiguation: 'later' })

  // startOfDay on GAP day: local 00:00 does not exist, so it is forwarded to DST side
  const startGap = qrono('2018-11-04 12:00:00.000').startOfDay()
  expect(startGap.toString()).toBe('2018-11-04T01:00:00.000-02:00')

  // startOfDay on the day before GAP is unaffected
  const startPrev = qrono('2018-11-03 12:00:00.000').startOfDay()
  expect(startPrev.toString()).toBe('2018-11-03T00:00:00.000-03:00')
})

test('Daylight saving time — startOfDay on OVERLAP day', () => {
  qrono.context({ localtime: true, disambiguation: 'later' })

  // startOfDay on OVERLAP day: 00:00 is unambiguous, so it behaves normally
  const startOverlap = qrono('2019-02-16 12:00:00.000').startOfDay()
  expect(startOverlap.toString()).toBe('2019-02-16T00:00:00.000-02:00')

  // startOfDay on the day after OVERLAP falls into standard time
  const startNext = qrono('2019-02-17 12:00:00.000').startOfDay()
  expect(startNext.toString()).toBe('2019-02-17T00:00:00.000-03:00')
})

test('Daylight saving time — the day starts at the first of two midnights', () => {
  // America/Havana 2019-11-03: 01:00 → 00:00 (-04:00 → -05:00), so 00:00–00:59 occurs twice
  withTimeZone('America/Havana', () => {
    for (const disambiguation of [
      'compatible',
      'earlier',
      'later',
      'reject',
    ] as const) {
      qrono.context({ localtime: true, disambiguation })
      const noon = qrono('2019-11-03 12:00')
      const midnight = '2019-11-03T00:00:00.000-04:00'
      expect(noon.startOfDay().toString()).toBe(midnight)
      expect(noon.minutesInDay()).toBe(1500)
      expect(qrono('2019-11-03').toString()).toBe(midnight)
      expect(qrono.date('2019-11-03').toDatetime().toString()).toBe(midnight)
      expect(qrono.date('2019-11-03').minutesInDay()).toBe(1500)
    }
  })
})

test('Daylight saving time — a date without a time starts the day', () => {
  // Midnight is skipped on 2018-11-04. The option applies only to a given time.
  const start = '2018-11-04T01:00:00.000-02:00'
  for (const disambiguation of [
    'compatible',
    'earlier',
    'later',
    'reject',
  ] as const) {
    qrono.context({ localtime: true, disambiguation })
    expect(qrono(2018, 11, 4).toString()).toBe(start)
    expect(qrono([2018, 11, 4]).toString()).toBe(start)
    expect(qrono({ year: 2018, month: 11, day: 4 }).toString()).toBe(start)
    expect(qrono('2018-11-04').toString()).toBe(start)
    expect(qrono.date(2018, 11, 4).toString()).toBe('2018-11-04')
    expect(qrono.date([2018, 11, 4]).toString()).toBe('2018-11-04')
    expect(qrono.date('2021-09-30').clone(2018, 11, 4).toString()).toBe(
      '2018-11-04'
    )
  }

  // A given time, or one kept from the source instance, still follows the option.
  expect(() => qrono(2018, 11, 4, 0)).toThrow(RangeError)
  expect(() => qrono('2021-09-30 00:30').clone(2018, 11, 4)).toThrow(RangeError)
  qrono.context({ disambiguation: 'earlier' })
  expect(qrono(2018, 11, 4, 0).toString()).toBe('2018-11-03T23:00:00.000-03:00')
  expect(qrono('2021-09-30 12:34').clone(2018, 11, 5).toString()).toBe(
    '2018-11-05T12:34:00.000-02:00'
  )
})

test('Offset change of a whole day is not an OVERLAP', () => {
  // Pacific/Apia skipped 2011-12-30 (-10:00 → +14:00). The day before occurs once.
  withTimeZone('Pacific/Apia', () => {
    for (const disambiguation of [
      'compatible',
      'earlier',
      'later',
      'reject',
    ] as const) {
      qrono.context({ localtime: true, disambiguation })
      expect(qrono('2011-12-29 21:20').toString()).toBe(
        '2011-12-29T21:20:00.000-10:00'
      )
    }
  })
})

test('Daylight saving time — startOfHour in GAP', () => {
  qrono.context({ localtime: true, disambiguation: 'later' })

  // startOfHour at 00:30 inside GAP: local 00:00 is forwarded to 01:00 DST
  const startHourGap = qrono('2018-11-04 00:30:00.000').startOfHour()
  expect(startHourGap.toString()).toBe('2018-11-04T01:00:00.000-02:00')
})

test('Daylight saving time — startOfHour in OVERLAP', () => {
  qrono.context({ localtime: true, disambiguation: 'earlier' })

  // startOfHour at 23:30 on DST side of OVERLAP
  const startHourOverlapDst = qrono('2019-02-16 23:30:00.000').startOfHour()
  expect(startHourOverlapDst.toString()).toBe('2019-02-16T23:00:00.000-02:00')

  qrono.context({ disambiguation: 'later' })
  // startOfHour at 23:30 on standard side of OVERLAP
  const startHourOverlapStd = qrono('2019-02-16 23:30:00.000').startOfHour()
  expect(startHourOverlapStd.toString()).toBe('2019-02-16T23:00:00.000-03:00')
})

test('Daylight saving time — startOfHour/Minute/Second keep the side of OVERLAP', () => {
  // Both passes of 23:30:15.005, as timestamps so that there is no ambiguity
  const first = Date.parse('2019-02-16T23:30:15.005-02:00')
  const second = Date.parse('2019-02-16T23:30:15.005-03:00')

  for (const disambiguation of [
    'compatible',
    'earlier',
    'later',
    'reject',
  ] as const) {
    qrono.context({ localtime: true, disambiguation })
    for (const [timestamp, offset] of [
      [first, '-02:00'],
      [second, '-03:00'],
    ] as const) {
      const time = qrono(timestamp)
      expect(time.startOfHour().toString()).toBe(
        `2019-02-16T23:00:00.000${offset}`
      )
      expect(time.startOfMinute().toString()).toBe(
        `2019-02-16T23:30:00.000${offset}`
      )
      expect(time.startOfSecond().toString()).toBe(
        `2019-02-16T23:30:15.000${offset}`
      )
    }
  }
})

// ---------------------------------------------------------------------------
// plus / minus — result lands inside GAP or OVERLAP
// ---------------------------------------------------------------------------

test('Daylight saving time — plus/minus result lands in GAP', () => {
  qrono.context({ localtime: true, disambiguation: 'later' })

  // +1 day from the day before GAP
  const afterPlus = qrono('2018-11-03 00:00:00.000').plus({ day: 1 })
  expect(afterPlus.toString()).toBe('2018-11-04T01:00:00.000-02:00')

  // -1 day from the day after GAP
  const afterMinus = qrono('2018-11-05 00:00:00.000').minus({ day: 1 })
  expect(afterMinus.toString()).toBe('2018-11-04T01:00:00.000-02:00')

  // GAP: +1h lands on non-existent 00:30
  const gapPlusDst = qrono('2018-11-03 23:30:00.000').plus({ hour: 1 })
  expect(gapPlusDst.toString()).toBe('2018-11-04T01:30:00.000-02:00')

  // GAP: -1h lands on non-existent 00:30
  const gapMinusDst = qrono('2018-11-04 01:30:00.000').minus({ hour: 1 })
  expect(gapMinusDst.toString()).toBe('2018-11-03T23:30:00.000-03:00')

  qrono.context({ disambiguation: 'earlier' })

  // Arithmetic to GAP is resolved the same way even with disambiguation='earlier'
  const afterPlusStd = qrono('2018-11-03 00:00:00.000').plus({ day: 1 })
  expect(afterPlusStd.toString()).toBe('2018-11-04T01:00:00.000-02:00')

  const afterMinusStd = qrono('2018-11-05 00:00:00.000').minus({ day: 1 })
  expect(afterMinusStd.toString()).toBe('2018-11-04T01:00:00.000-02:00')

  const gapPlusStd = qrono('2018-11-03 23:30:00.000').plus({ hour: 1 })
  expect(gapPlusStd.toString()).toBe('2018-11-04T01:30:00.000-02:00')

  const gapMinusStd = qrono('2018-11-04 01:30:00.000').minus({ hour: 1 })
  expect(gapMinusStd.toString()).toBe('2018-11-03T23:30:00.000-03:00')
})

test('Daylight saving time — plus/minus result lands in OVERLAP', () => {
  qrono.context({ localtime: true, disambiguation: 'later' })

  // +1 day from the day before OVERLAP
  const afterPlus = qrono('2019-02-15 23:30:00.000').plus({ day: 1 })
  expect(afterPlus.toString()).toBe('2019-02-16T23:30:00.000-02:00')

  // -1 day from the day after OVERLAP
  const afterMinus = qrono('2019-02-17 23:30:00.000').minus({ day: 1 })
  expect(afterMinus.toString()).toBe('2019-02-16T23:30:00.000-02:00')

  // +1h lands on duplicated 23:30
  const overlapPlusDst = qrono('2019-02-16 22:30:00.000').plus({ hour: 1 })
  expect(overlapPlusDst.toString()).toBe('2019-02-16T23:30:00.000-02:00')

  // -1h lands on duplicated 23:30
  const overlapMinusDst = qrono('2019-02-17 00:30:00.000').minus({ hour: 1 })
  expect(overlapMinusDst.toString()).toBe('2019-02-16T23:30:00.000-03:00')

  qrono.context({ disambiguation: 'earlier' })
  // Arithmetic to OVERLAP is resolved the same way even with disambiguation='earlier'
  const afterPlusStd = qrono('2019-02-15 23:30:00.000').plus({ day: 1 })
  expect(afterPlusStd.toString()).toBe('2019-02-16T23:30:00.000-02:00')

  const afterMinusStd = qrono('2019-02-17 23:30:00.000').minus({ day: 1 })
  expect(afterMinusStd.toString()).toBe('2019-02-16T23:30:00.000-02:00')

  const overlapPlusStd = qrono('2019-02-16 22:30:00.000').plus({ hour: 1 })
  expect(overlapPlusStd.toString()).toBe('2019-02-16T23:30:00.000-02:00')

  const overlapMinusStd = qrono('2019-02-17 00:30:00.000').minus({ hour: 1 })
  expect(overlapMinusStd.toString()).toBe('2019-02-16T23:30:00.000-03:00')
})

test('Daylight saving time — plus/minus crossing DST boundary (wall clock)', () => {
  qrono.context({ localtime: true, disambiguation: 'later' })

  // +1h just before GAP: crosses the gap, so wall clock advances by 2h
  // 23:30-03:00 + 1h = 00:30 (inside GAP) → forwarded → 01:30-02:00
  const crossGap = qrono('2018-11-03 23:30:00.000').plus({ hour: 1 })
  expect(crossGap.toString()).toBe('2018-11-04T01:30:00.000-02:00')

  qrono.context({ disambiguation: 'earlier' })

  // +1h just inside OVERLAP (DST side) crosses back to standard time
  // 23:30-02:00 + 1h = 23:30-03:00 (same local clock time, different offset)
  const crossOverlap = qrono('2019-02-16 23:30:00.000').plus({ hour: 1 })
  expect(crossOverlap.toString()).toBe('2019-02-16T23:30:00.000-03:00')
})

// ---------------------------------------------------------------------------
// Field setters (hour, minute) — result lands inside GAP or OVERLAP
// ---------------------------------------------------------------------------

test('Changing the date keeps the time of day', () => {
  for (const localtime of [true, false]) {
    qrono.context({ localtime, disambiguation: 'compatible' })
    const time = qrono('2021-09-30 12:34:56.789')
    const changes: [ReturnType<typeof qrono>, number[]][] = [
      [time.year(2024), [2024, 9, 30]],
      [time.month(12), [2021, 12, 30]],
      [time.day(1), [2021, 9, 1]],
      [time.clone({ month: 12, day: 25 }), [2021, 12, 25]],
      [time.clone(2024, 1, 2), [2024, 1, 2]],
    ]
    for (const [changed, date] of changes) {
      expect(changed.toArray()).toEqual([...date, 12, 34, 56, 789])
    }
  }
})

test('Daylight saving time — changing the date to a GAP day', () => {
  // The time that is kept can fall in the gap, so the option applies to it.
  qrono.context({ localtime: true, disambiguation: 'later' })
  expect(qrono('2018-11-03 00:30').day(4).toString()).toBe(
    '2018-11-04T01:30:00.000-02:00'
  )
  qrono.context({ disambiguation: 'earlier' })
  expect(qrono('2018-11-03 00:30').day(4).toString()).toBe(
    '2018-11-03T23:30:00.000-03:00'
  )
})

test('Daylight saving time — field setter result lands in GAP', () => {
  qrono.context({ localtime: true, disambiguation: 'later' })

  // Setting hour(0) on GAP day: local 00:00 does not exist → mapped to DST side
  const atGap = qrono('2018-11-04 12:00:00.000').hour(0)
  expect(atGap.toString()).toBe('2018-11-04T01:00:00.000-02:00')

  qrono.context({ disambiguation: 'earlier' })
  // disambiguation='earlier' → mapped to standard side
  const atGapStd = qrono('2018-11-04 12:00:00.000').hour(0)
  expect(atGapStd.toString()).toBe('2018-11-03T23:00:00.000-03:00')
})

test('Daylight saving time — field setter result lands in OVERLAP', () => {
  qrono.context({ localtime: true, disambiguation: 'earlier' })

  // disambiguation='earlier' → DST side (-02:00)
  const atOverlapDst = qrono('2019-02-16 12:00:00.000').hour(23).minute(30)
  expect(atOverlapDst.toString()).toBe('2019-02-16T23:30:00.000-02:00')

  qrono.context({ disambiguation: 'later' })
  // disambiguation='later' → standard side (-03:00)
  const atOverlapStd = qrono('2019-02-16 12:00:00.000').hour(23).minute(30)
  expect(atOverlapStd.toString()).toBe('2019-02-16T23:30:00.000-03:00')
})

// ---------------------------------------------------------------------------
// QronoDate
// ---------------------------------------------------------------------------

test('QronoDate basic', () => {
  const millisecondsPerDay = 24 * 60 * 60 * 1000
  const todayNumeric = Math.trunc(Date.now() / millisecondsPerDay)
  const todayString = dateText(Date.now()).substring(0, 10)
  expect(qrono.date().valueOf()).toBe(todayNumeric)
  expect(+qrono.date()).toBe(todayNumeric)
  expect(qrono.date(todayNumeric).toString()).toBe(todayString)
  expect(qrono.date(new Date()).toString()).toBe(todayString)
  expect(qrono.date(qrono(2020, 10)).toString()).toBe(
    dateText(Date.UTC(2020, 9)).substring(0, 10)
  )
  qrono.context({ localtime: true })
  expect(qrono.date(2000, 1, 1).toDatetime().toString()).toBe(
    '2000-01-01T00:00:00.000-02:00'
  )
  expect(qrono.date(3000, 12, 31).startOfYear().toString()).toBe('3000-01-01')
  expect(qrono.date(3000, 12, 31).startOfMonth().toString()).toBe('3000-12-01')
  expect(qrono.date(2999, 12, 31).year()).toBe(2999)
  expect(qrono.date(2999, 12, 31).month()).toBe(12)
  expect(qrono.date(2999, 12, 31).day()).toBe(31)
  expect(qrono.date('2021-09-30').toArray()).toEqual([2021, 9, 30])
  const dateObj = qrono.date('2021-09-30').toObject()
  expect(dateObj).toEqual({ year: 2021, month: 9, day: 30 })
  expect(dateObj).not.toHaveProperty('hour')

  const date = qrono.date('2021-09-30')
  expect(date.toDatetime().isSame(qrono('2021-09-30'))).toBe(true)

  expect(qrono.date(2021, 12, 31).plus({ day: 1 }).toString()).toBe(
    '2022-01-01'
  )
  expect(qrono.date(2021, 12, 31).minus({ month: 1 }).toString()).toBe(
    '2021-11-30'
  )

  expect(qrono.date('2018-01-01').hasOffsetChangeInYear()).toBe(true)
  expect(qrono.date('2020-01-01').hasOffsetChangeInYear()).toBe(false)
})

test('QronoDate — days do not depend on the time zone', () => {
  // date, days since 1970-01-01, day of the year, ISO week
  const cases: [string, number, number, number][] = [
    ['1970-01-01', 0, 1, 1],
    ['1969-12-31', -1, 365, 1],
    ['2015-04-06', 16531, 96, 15],
    ['2024-07-15', 19919, 197, 29],
    ['2024-12-31', 20088, 366, 1],
  ]
  for (const zone of [
    'America/New_York',
    'Asia/Tokyo',
    'Australia/Sydney',
    'Europe/London',
  ]) {
    withTimeZone(zone, () => {
      for (const localtime of [true, false]) {
        qrono.context({ localtime, disambiguation: 'compatible' })
        for (const [input, days, dayOfYear, week] of cases) {
          const date = qrono.date(input)
          const label = `${zone} ${localtime} ${input}`
          expect(date.valueOf(), label).toBe(days)
          expect(qrono.date(days).toString(), label).toBe(input)
          expect(date.clone(days + 1).valueOf(), label).toBe(days + 1)
          expect(date.dayOfYear(), label).toBe(dayOfYear)
          expect(date.weekOfYear(), label).toBe(week)
          expect(qrono(input).dayOfYear(), label).toBe(dayOfYear)
          expect(qrono(input).weekOfYear(), label).toBe(week)
        }
      }
    })
  }
})

test('QronoDate — plus/minus across DST transition', () => {
  // QronoDate operates on calendar dates only, so DST gaps/overlaps do not affect day arithmetic
  expect(qrono.date('2018-11-03').plus({ day: 1 }).toString()).toBe(
    '2018-11-04'
  )
  expect(qrono.date('2018-11-05').minus({ day: 1 }).toString()).toBe(
    '2018-11-04'
  )
  expect(qrono.date('2019-02-15').plus({ day: 1 }).toString()).toBe(
    '2019-02-16'
  )
  expect(qrono.date('2019-02-17').minus({ day: 1 }).toString()).toBe(
    '2019-02-16'
  )
})

test('QronoDate — changing the date does not depend on the option', () => {
  // Asia/Gaza skipped midnight on 2015-03-28, so that day starts at 01:00.
  // On 2024-10-26, 01:00–01:59 occurs twice.
  withTimeZone('Asia/Gaza', () => {
    for (const disambiguation of [
      'compatible',
      'earlier',
      'later',
      'reject',
    ] as const) {
      qrono.context({ localtime: true, disambiguation })
      const date = qrono.date('2015-03-28')
      expect(date.clone('2024-10-26').toString()).toBe('2024-10-26')
      expect(date.clone({ year: 2024, month: 10, day: 26 }).toString()).toBe(
        '2024-10-26'
      )
    }
  })
})

test('QronoDate — toDatetime on DST transition days', () => {
  qrono.context({ localtime: true })

  // GAP day: toDatetime produces 00:00, which does not exist → forwarded to DST side
  const gapDay = qrono.date('2018-11-04').toDatetime()
  expect(gapDay.toString()).toBe('2018-11-04T01:00:00.000-02:00')

  // OVERLAP day: 00:00 is unambiguous → standard behaviour (still in DST at start of day)
  const overlapDay = qrono.date('2019-02-16').toDatetime()
  expect(overlapDay.toString()).toBe('2019-02-16T00:00:00.000-02:00')

  // Day after OVERLAP: 00:00 is in standard time
  const afterOverlapDay = qrono.date('2019-02-17').toDatetime()
  expect(afterOverlapDay.toString()).toBe('2019-02-17T00:00:00.000-03:00')
})

test('QronoDate comparison', () => {
  const base = qrono.date('2021-09-30')
  const sameDay = qrono.date('2021-09-30')
  const nextDay = qrono.date('2021-10-01')
  const prevDay = qrono.date('2021-09-29')
  const comparisons: [
    'isSame' | 'isBefore' | 'isAfter' | 'isSameOrBefore' | 'isSameOrAfter',
    ReturnType<typeof qrono.date>,
    boolean,
  ][] = [
    ['isSame', sameDay, true],
    ['isSame', nextDay, false],
    ['isBefore', nextDay, true],
    ['isBefore', prevDay, false],
    ['isAfter', prevDay, true],
    ['isAfter', nextDay, false],
    ['isSameOrBefore', sameDay, true],
    ['isSameOrBefore', nextDay, true],
    ['isSameOrBefore', prevDay, false],
    ['isSameOrAfter', sameDay, true],
    ['isSameOrAfter', prevDay, true],
    ['isSameOrAfter', nextDay, false],
  ]
  for (const [name, other, expected] of comparisons) {
    expect(base[name](other)).toBe(expected)
  }
  const between: [
    ReturnType<typeof qrono.date>,
    ReturnType<typeof qrono.date>,
    ReturnType<typeof qrono.date>,
    boolean,
  ][] = [
    [base, prevDay, nextDay, true],
    [base, sameDay, sameDay, true],
    [nextDay, base, sameDay, false],
  ]
  for (const [target, from, to, expected] of between) {
    expect(target.isBetween(from, to)).toBe(expected)
  }
})

// ---------------------------------------------------------------------------
// Defaults and invalid arguments
// ---------------------------------------------------------------------------

test('Default context is UTC and compatible', async () => {
  // beforeEach changes the shared default, so look at a fresh copy of the module.
  vi.resetModules()
  const { qrono: fresh } = await import('../src/qrono.js')
  const expected = { localtime: false, disambiguation: 'compatible' }
  expect(fresh.context()).toEqual(expected)
  expect(fresh().context()).toEqual(expected)
})

test('Invalid arguments throw', () => {
  const time = qrono('2024-01-15')
  const date = qrono.date('2024-01-15')
  // `as never` passes values that the types reject.
  const cases: [string, () => unknown, typeof RangeError][] = [
    // Construction
    ['no time field', () => qrono({}, {} as never), RangeError],
    ['fraction in fields', () => qrono([2024, 1.5]), RangeError],
    ['fraction in an object', () => qrono({ month: 1.5 }), RangeError],
    ['NaN in an object', () => qrono({ year: NaN }), RangeError],
    ['null in an object', () => qrono({ year: null as never }), RangeError],
    ['string in an object', () => qrono({ year: '1' as never }), RangeError],
    ['date fraction in an object', () => qrono.date({ day: 1.5 }), RangeError],
    // Setters
    ['set fraction', () => time.day(1.5), RangeError],
    ['set NaN', () => time.hour(NaN), RangeError],
    ['set null', () => time.year(null as never), RangeError],
    ['date set fraction', () => date.day(1.5), RangeError],
    ['8 fields', () => qrono([2024, 1, 1, 0, 0, 0, 0, 0] as never), RangeError],
    ['boolean', () => qrono(true as never), TypeError],
    // Parsing
    ['not a date', () => qrono('tomorrow'), RangeError],
    ['month 13', () => qrono('2024-13-01'), RangeError],
    ['hour 25', () => qrono('2024-01-15 25:00'), RangeError],
    // Qrono arithmetic
    ['plus no time field', () => time.plus({}), RangeError],
    ['plus fraction in an object', () => time.plus({ day: 1.5 }), RangeError],
    ['plus NaN in an object', () => time.plus({ day: NaN }), RangeError],
    ['minus NaN in an object', () => time.minus({ hour: NaN }), RangeError],
    ['plus fraction', () => time.plus([1, 1.5]), RangeError],
    [
      'plus 8 fields',
      () => time.plus([0, 0, 0, 0, 0, 0, 0, 1] as never),
      RangeError,
    ],
    ['plus string', () => time.plus('1' as never), TypeError],
    // QronoDate arithmetic
    [
      'date plus 4 numbers',
      () => date.plus(...([1, 1, 1, 1] as unknown as [number])),
      RangeError,
    ],
    ['date plus no time field', () => date.plus({}), RangeError],
    [
      'date plus fraction in an object',
      () => date.plus({ day: 1.5 }),
      RangeError,
    ],
    ['date plus NaN in an object', () => date.plus({ day: NaN }), RangeError],
    ['date plus fraction', () => date.plus([1, 1.5]), RangeError],
    [
      'date plus 4 elements',
      () => date.plus([1, 1, 1, 1] as never),
      RangeError,
    ],
    ['date plus string', () => date.plus('1' as never), TypeError],
  ]
  for (const [name, call, error] of cases) {
    expect(call, name).toThrow(error)
  }
})

test('Parse string with offset', () => {
  const cases: [string, string][] = [
    ['2021-09-30T12:34:56Z', '2021-09-30T12:34:56.000Z'],
    ['2021-09-30T12:34+09:00', '2021-09-30T03:34:00.000Z'],
    ['2021-09-30T12:34-04:00', '2021-09-30T16:34:00.000Z'],
  ]
  for (const [input, expected] of cases) {
    expect(qrono(input).toString()).toBe(expected)
    // The offset in the string wins over the local time zone.
    expect(qrono({ localtime: true }, input).valueOf()).toBe(
      Date.parse(expected)
    )
  }
})

// ---------------------------------------------------------------------------
// Calendar
// ---------------------------------------------------------------------------

test('Leap years', () => {
  const cases: [number, boolean][] = [
    [1900, false], // divisible by 100
    [2000, true], // divisible by 400
    [2023, false],
    [2024, true],
    [2100, false],
  ]
  for (const [year, leap] of cases) {
    const time = qrono(year, 2)
    expect(time.isLeapYear()).toBe(leap)
    expect(time.daysInYear()).toBe(leap ? 366 : 365)
    expect(time.daysInMonth()).toBe(leap ? 29 : 28)
    expect(qrono.date(year, 2, 1).isLeapYear()).toBe(leap)
  }
})

test('daysInMonth and endOfMonth of every month', () => {
  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  for (const [index, day] of days.entries()) {
    const month = index + 1
    expect(qrono(2023, month).daysInMonth()).toBe(day)
    expect(qrono.date(2023, month, 1).endOfMonth().toArray()).toEqual([
      2023,
      month,
      day,
    ])
  }
  expect(qrono.date('2024-02-10').endOfMonth().toString()).toBe('2024-02-29')
})

test('QronoDate — endOfYear', () => {
  expect(qrono.date('2023-02-10').endOfYear().toString()).toBe('2023-12-31')
  expect(qrono.date('2024-12-31').endOfYear().toString()).toBe('2024-12-31')
})

test('ISO weeks around the turn of the year', () => {
  // date, week, year of the week, weeks in the calendar year of the date
  const cases: [string, number, number, number][] = [
    ['2015-01-01', 1, 2015, 53], // starts on Thursday
    ['2016-01-01', 53, 2015, 52], // leap year that starts on Friday
    ['2018-12-31', 1, 2019, 52],
    ['2020-01-01', 1, 2020, 53], // leap year that starts on Wednesday
    ['2020-12-31', 53, 2020, 53],
    ['2021-01-03', 53, 2020, 52],
    ['2021-01-04', 1, 2021, 52],
    ['2024-01-01', 1, 2024, 52], // leap year that starts on Monday
  ]
  for (const [input, week, year, weeks] of cases) {
    for (const time of [qrono(input), qrono.date(input)]) {
      expect(time.weekOfYear(), input).toBe(week)
      expect(time.yearOfWeek(), input).toBe(year)
      expect(time.weeksInYear(), input).toBe(weeks)
    }
  }
})

test('isBetween includes both ends in either order', () => {
  // Day of September 2021, expected to be between the 10th and the 20th
  const cases: [number, boolean][] = [
    [9, false],
    [10, true],
    [15, true],
    [20, true],
    [21, false],
  ]
  for (const [day, expected] of cases) {
    const time = qrono(2021, 9, day)
    const [from, to] = [qrono(2021, 9, 10), qrono(2021, 9, 20)]
    expect(time.isBetween(from, to)).toBe(expected)
    expect(time.isBetween(to, from)).toBe(expected)
    const [fromDate, toDate] = [from.toDate(), to.toDate()]
    expect(time.toDate().isBetween(fromDate, toDate)).toBe(expected)
    expect(time.toDate().isBetween(toDate, fromDate)).toBe(expected)
  }
})

// ---------------------------------------------------------------------------
// Daylight saving time in other time zones
// ---------------------------------------------------------------------------

test('Daylight saving time — UTC mode ignores the time zone of the system', () => {
  // GAP day, DST and OVERLAP day in America/Sao_Paulo
  for (const input of ['2018-11-04', '2018-12-15', '2019-02-16']) {
    const time = qrono(input)
    expect(time.isInDst()).toBe(false)
    expect(time.hasOffsetChangeInYear()).toBe(false)
    expect(time.hasOffsetChangeInDay()).toBe(false)
    expect(time.minutesInDay()).toBe(1440)
  }
})

test('Daylight saving time — isInDst across time zones', () => {
  const cases: [string, string, boolean][] = [
    // DST: 2024-03-10 02:00 – 2024-11-03 02:00
    ['America/New_York', '2024-01-15 12:00', false],
    ['America/New_York', '2024-03-10 01:59', false],
    ['America/New_York', '2024-03-10 03:00', true],
    ['America/New_York', '2024-07-04 12:00', true],
    ['America/New_York', '2024-07-15 12:00', true],
    ['America/New_York', '2024-11-03 00:59', true],
    ['America/New_York', '2024-11-03 02:00', false],
    ['America/New_York', '2024-12-31 12:00', false],
    ['Europe/London', '2024-07-04 12:00', true],
    ['Europe/London', '2024-12-04 12:00', false],
    // Southern hemisphere: DST spans the turn of the year
    ['Australia/Sydney', '2024-01-04 12:00', true],
    ['Australia/Sydney', '2024-07-04 12:00', false],
    ['Australia/Sydney', '2024-12-31 12:00', true],
    // Standard time moved forward in 2011 and back in 2014, without DST
    ['Europe/Moscow', '2010-07-04 12:00', true],
    ['Europe/Moscow', '2012-07-04 12:00', false],
    ['Europe/Moscow', '2014-07-04 12:00', false],
    ['Asia/Tokyo', '2024-07-04 12:00', false],
  ]
  qrono.context({ localtime: true, disambiguation: 'compatible' })
  for (const [zone, input, expected] of cases) {
    withTimeZone(zone, () => {
      expect(qrono(input).isInDst(), `${zone} ${input}`).toBe(expected)
    })
  }
})

test('Daylight saving time — hasOffsetChangeInYear across time zones', () => {
  const cases: [string, number, boolean][] = [
    ['America/New_York', 2024, true],
    ['America/Sao_Paulo', 2019, true], // DST ended in February for good
    ['America/Sao_Paulo', 2020, false],
    ['Africa/Casablanca', 2024, true], // only during Ramadan, 03-10 – 04-14
    ['America/Caracas', 2015, false],
    ['America/Caracas', 2016, true], // standard time moved on 05-01
    ['Asia/Tokyo', 2024, false],
  ]
  qrono.context({ localtime: true, disambiguation: 'compatible' })
  for (const [zone, year, expected] of cases) {
    withTimeZone(zone, () => {
      // The answer is about the year, so every date in it gives the same one.
      for (let month = 1; month <= 12; month++) {
        const time = qrono(year, month, 20, 12)
        expect(time.hasOffsetChangeInYear(), `${zone} ${time}`).toBe(expected)
      }
      expect(qrono(year, 1, 1).hasOffsetChangeInYear()).toBe(expected)
      expect(qrono(year, 12, 31, 23, 59).hasOffsetChangeInYear()).toBe(expected)
    })
  }
})

test('Daylight saving time — startOfHour when the offset changes within the hour', () => {
  // Australia/Lord_Howe 2019-04-07: 02:00 → 01:30 (+11:00 → +10:30)
  qrono.context({ localtime: true, disambiguation: 'compatible' })
  withTimeZone('Australia/Lord_Howe', () => {
    const second = qrono(Date.parse('2019-04-07T01:45:30.500+10:30'))
    expect(second.startOfHour().toString()).toBe(
      '2019-04-07T01:00:00.000+11:00'
    )
  })
})

test('toString of a local time without an offset', () => {
  qrono.context({ localtime: true, disambiguation: 'compatible' })
  withTimeZone('Europe/London', () => {
    expect(qrono('2024-01-15 12:00').toString()).toBe(
      '2024-01-15T12:00:00.000+00:00'
    )
  })
})

test('Construction from a string without separators', () => {
  const cases: [string, string][] = [
    ['20210930', '2021-09-30T00:00:00.000Z'],
    ['20210930T1234', '2021-09-30T12:34:00.000Z'],
    ['20210930 123456.789', '2021-09-30T12:34:56.789Z'],
    ['2021-09-30T12:34:56:789', '2021-09-30T12:34:56.789Z'],
    ['20210930T123456+0900', '2021-09-30T03:34:56.000Z'],
    ['2021-09-30+09:00', '2021-09-29T15:00:00.000Z'],
    ['0050/1/1 0:00Z', '0050-01-01T00:00:00.000Z'],
  ]
  for (const [input, expected] of cases) {
    expect(qrono(input).toString(), input).toBe(expected)
  }
})

test('Construction from a string that is not a real time throws', () => {
  for (const localtime of [true, false]) {
    qrono.context({ localtime, disambiguation: 'compatible' })
    for (const input of [
      '2021-02-29',
      '2021-02-31',
      '2021-04-31T12:34',
      '2021-04-31T12:34Z',
      '2021-00-10',
      '2021-13-10',
      '2021-09-00',
      '2021-09-30T12',
      '2021-09-30T123',
      '2021-09-30T24:01',
      '2021-13-01T24:00',
      '2021-02-31T24:00',
      '2021-09-30T12:60',
      '2021-09-30T12:34:60',
      '2021-09-30T12:34+24:00',
      '2021-09-30T12:34+09:60',
    ]) {
      expect(() => qrono(input), input).toThrow(RangeError)
    }
    expect(qrono('2024-02-29').day(), 'leap day').toBe(29)
    expect(qrono('2021-09-30T24:00').toArray().slice(0, 4)).toEqual([
      2021, 10, 1, 0,
    ])
  }
})

test('Construction with a context and another instance', () => {
  const time = qrono('2021-09-30T12:34Z')
  const local = qrono({ localtime: true }, time)
  expect(local.toString()).toBe('2021-09-30T09:34:00.000-03:00')
  // Fields that are not given come from the instance.
  const strict = time.context({ disambiguation: 'reject' })
  expect(qrono({ localtime: true }, strict).context()).toEqual({
    localtime: true,
    disambiguation: 'reject',
  })
  expect(qrono.date({ localtime: true }, time).toString()).toBe('2021-09-30')
  expect(
    qrono.date({ localtime: true }, qrono('2021-09-30T01:00Z')).toString()
  ).toBe('2021-09-29')
})

test('Fields that are not given default to 1970-01-01', () => {
  for (const localtime of [true, false]) {
    const time = qrono({ localtime }, { hour: 5 })
    expect(time.toArray()).toEqual([1970, 1, 1, 5, 0, 0, 0])
  }
})

test('Month 0 is December of the previous year', () => {
  for (const localtime of [true, false]) {
    const time = qrono({ localtime }, '2021-09-30 12:34')
    expect(time.month(0).toArray()).toEqual([2020, 12, 30, 12, 34, 0, 0])
    expect(time.month(-1).toArray()).toEqual([2020, 11, 30, 12, 34, 0, 0])
  }
})

test('Parse the expanded years that toString() returns', () => {
  for (const localtime of [true, false]) {
    qrono.context({ localtime, disambiguation: 'compatible' })
    for (const year of [-200000, -1, 0, 24, 9999, 10000, 12024, 200000]) {
      const time = qrono(year, 2, 3, 4, 5, 6, 7)
      // Old local offsets have seconds, which the text does not keep.
      if (!localtime || year > 2000) {
        expect(+qrono(time.toString())).toBe(+time)
      }
      const date = time.toDate()
      expect(+qrono.date(date.toString())).toBe(+date)
    }
  }
  qrono.context({ localtime: false })
  expect(qrono('+0120240203').toString()).toBe('+012024-02-03T00:00:00.000Z')
  expect(qrono('+002024').toString()).toBe('2024-01-01T00:00:00.000Z')
  for (const text of [
    '-000000-01-01',
    '+12024-01-01',
    '12024-01-01',
    '+2024-01-01',
    '+012024-02-30',
    '+999999-01-01',
  ]) {
    expect(() => qrono(text), text).toThrow(RangeError)
  }
})

test('Years outside 0000–9999 use the expanded format', () => {
  for (const localtime of [true, false]) {
    qrono.context({ localtime, disambiguation: 'compatible' })
    expect(qrono.date(10000, 1, 2).toString()).toBe('+010000-01-02')
    expect(qrono.date(-1, 1, 2).toString()).toBe('-000001-01-02')
    expect(qrono(10000, 1, 2).toString()).toMatch(/^\+010000-01-02T00:00:00/)
    expect(qrono(-1, 1, 2).toString()).toMatch(/^-000001-01-02T00:00:00/)
    expect(qrono(9999, 1, 2).toString()).toMatch(/^9999-01-02T/)
    expect(qrono(0, 1, 2).toString()).toMatch(/^0000-01-02T/)
  }
})

test('Daylight saving time — values that overflow are not a GAP', () => {
  withTimeZone('America/New_York', () => {
    for (const disambiguation of ['earlier', 'later', 'reject'] as const) {
      const time = qrono(
        { localtime: true, disambiguation },
        '2021-03-14 10:00'
      )
      expect(time.minute(90).toString()).toBe('2021-03-14T11:30:00.000-04:00')
    }
  })
})

test('Daylight saving time — reject tells the time and the reason', () => {
  withTimeZone('America/New_York', () => {
    qrono.context({ localtime: true, disambiguation: 'reject' })
    expect(() => qrono('2021-03-14 02:30')).toThrow(
      'Requested local time 2021-03-14T02:30:00.000 does not exist.'
    )
    expect(() => qrono('2021-11-07 01:30')).toThrow(
      'Requested local time 2021-11-07T01:30:00.000 is ambiguous.'
    )
  })
})

test('Daylight saving time — plus moves on from the second time of an OVERLAP', () => {
  withTimeZone('America/New_York', () => {
    const second = qrono({ localtime: true }, '2021-11-07T01:30:00-05:00')
    expect(second.plus([0, 0, 0, 1]).toString()).toBe(
      '2021-11-07T02:30:00.000-05:00'
    )
    expect(second.plus({ year: 0, month: 0, day: 0 }).isSame(second)).toBe(true)
    expect(second.minus([0, 0, 0, 0, 1]).toString()).toBe(
      '2021-11-07T01:29:00.000-05:00'
    )
  })
})

test('Daylight saving time — startOfMonth when midnight is skipped', () => {
  // America/Asuncion skipped 2017-10-01 00:00–00:59.
  withTimeZone('America/Asuncion', () => {
    for (const disambiguation of [
      'compatible',
      'earlier',
      'later',
      'reject',
    ] as const) {
      const time = qrono({ localtime: true, disambiguation }, '2017-10-15')
      const start = time.startOfMonth()
      expect(start.toString()).toBe('2017-10-01T01:00:00.000-03:00')
      expect(start.context().disambiguation).toBe(disambiguation)
      expect(time.startOfYear().toString()).toBe(
        '2017-01-01T00:00:00.000-03:00'
      )
      expect(time.toDate().startOfMonth().toString()).toBe('2017-10-01')
    }
  })
})

test('QronoDate — keeps the context it was made with', () => {
  const context = { localtime: true, disambiguation: 'reject' } as const
  // The default context is UTC here.
  withTimeZone('America/New_York', () => {
    const date = qrono(context, '2021-03-14 12:00').toDate()
    for (const same of [
      date,
      date.clone(),
      date.month(3),
      date.plus(0),
      date.startOfMonth().day(14),
    ]) {
      expect(same.toDatetime().context()).toEqual(context)
      expect(same.toDatetime().toString()).toBe('2021-03-14T00:00:00.000-05:00')
      expect(same.minutesInDay()).toBe(23 * 60)
      expect(same.hasOffsetChangeInDay()).toBe(true)
      expect(same.hasOffsetChangeInYear()).toBe(true)
    }
  })
})

test('QronoDate — a time that is given does not need disambiguation', () => {
  for (const disambiguation of [
    'compatible',
    'earlier',
    'later',
    'reject',
  ] as const) {
    qrono.context({ localtime: true, disambiguation })
    expect(qrono.date('2018-11-04 00:30').toString()).toBe('2018-11-04')
    expect(qrono.date('2019-02-16 23:30').toString()).toBe('2019-02-16')
  }
})

test('QronoDate — a context before a day count', () => {
  for (const localtime of [true, false]) {
    const date = qrono.date({ localtime }, 19000)
    expect(date.toString()).toBe('2022-01-08')
    expect(date.toDatetime().context().localtime).toBe(localtime)
    expect(qrono.date({ localtime }, 2022, 1, 8).valueOf()).toBe(19000)
  }
})
