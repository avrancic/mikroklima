import dayjs from 'dayjs'

export function fmtDateTime(d) {
  return dayjs(d).format('YYYY-MM-DD HH:mm')
}

export function isoNowMinus(days) {
  return dayjs().subtract(days, 'day').toISOString()
}
