export function getComplianceColor(rate) {
  if (
    rate == null ||
    !Number.isFinite(rate) ||
    rate < 0 ||
    rate > 100
  ) {
    return "gray";
  }

  if (rate >= 90) {
    return "green";
  }

  if (rate >= 70) {
    return "orange";
  }

  return "red";
}