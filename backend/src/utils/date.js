const moment = require('moment');

const formatDate = (date, format = 'YYYY-MM-DD HH:mm:ss') => {
  return moment(date).format(format);
};

const parseDate = (dateStr) => {
  return moment(dateStr).toDate();
};

const getStartOfDay = (date = new Date()) => {
  return moment(date).startOf('day').toDate();
};

const getEndOfDay = (date = new Date()) => {
  return moment(date).endOf('day').toDate();
};

const getStartOfMonth = (date = new Date()) => {
  return moment(date).startOf('month').toDate();
};

const getEndOfMonth = (date = new Date()) => {
  return moment(date).endOf('month').toDate();
};

const diffDays = (date1, date2) => {
  return moment(date1).diff(moment(date2), 'days');
};

const addDays = (date, days) => {
  return moment(date).add(days, 'days').toDate();
};

const isBetween = (date, start, end) => {
  return moment(date).isBetween(moment(start), moment(end), null, '[]');
};

const getMonthStr = (date = new Date()) => {
  return moment(date).format('YYYY-MM');
};

module.exports = {
  formatDate,
  parseDate,
  getStartOfDay,
  getEndOfDay,
  getStartOfMonth,
  getEndOfMonth,
  diffDays,
  addDays,
  isBetween,
  getMonthStr
};
