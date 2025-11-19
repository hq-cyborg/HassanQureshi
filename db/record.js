function validateRecord(record) {
  if (!record.name || !record.value) {
    throw new Error("Record must have both name and value.");
  }
  return true;
}

module.exports = { validateRecord };

