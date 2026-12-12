function asyncHandler(fn) { return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next); }
function publicUser(row) {
  const { password, ...safe } = row;
  return safe;
}
module.exports = { asyncHandler, publicUser };
