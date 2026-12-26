const calendar = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "medium",
});

export const formatDateTime = (time: number | null) => {
  if (time === null) {
    return "none";
  }

  return calendar.format(new Date(time));
};
