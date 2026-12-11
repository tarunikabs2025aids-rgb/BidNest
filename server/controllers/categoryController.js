const Category = require('../models/Category');
const Requirement = require('../models/Requirement');
const { ApiError, sendResponse, asyncHandler } = require('../utils/apiResponse');
const { logAudit } = require('../services/auditService');

exports.listCategories = asyncHandler(async (req, res) => {
  const { all } = req.query;
  const filter = all === 'true' ? {} : { isActive: true };
  const categories = await Category.find(filter).sort({ sortOrder: 1, name: 1 });

  const openCounts = await Requirement.aggregate([
    { $match: { status: { $in: ['open', 'closing_soon'] } } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);

  const countMap = new Map(openCounts.map((c) => [c._id.toString(), c.count]));
  const enriched = categories.map((cat) => ({
    ...cat.toObject(),
    activeAuctionCount: countMap.get(cat._id.toString()) || 0,
  }));

  return sendResponse(res, 200, 'Categories fetched.', enriched);
});

exports.createCategory = asyncHandler(async (req, res) => {
  const { name, icon, description, subcategories, isActive, sortOrder } = req.body;
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const existing = await Category.findOne({ $or: [{ name }, { slug }] });
  if (existing) {
    throw new ApiError(409, 'Category with this name already exists.');
  }

  const category = await Category.create({
    name,
    slug,
    icon: icon || 'Briefcase',
    description: description || '',
    subcategories: subcategories || [],
    isActive: isActive !== undefined ? isActive : true,
    sortOrder: sortOrder || 0,
  });

  await logAudit({
    actor: req.user._id,
    action: 'CATEGORY_CREATED',
    targetType: 'Category',
    targetId: category._id,
    details: { name },
    ip: req.ip,
  });

  return sendResponse(res, 201, 'Category created.', category);
});

exports.updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const category = await Category.findById(id);
  if (!category) throw new ApiError(404, 'Category not found.');

  const { name, icon, description, subcategories, isActive, sortOrder } = req.body;
  if (name) {
    category.name = name;
    category.slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  if (icon !== undefined) category.icon = icon;
  if (description !== undefined) category.description = description;
  if (subcategories !== undefined) category.subcategories = subcategories;
  if (isActive !== undefined) category.isActive = isActive;
  if (sortOrder !== undefined) category.sortOrder = sortOrder;

  await category.save();
  await logAudit({
    actor: req.user._id,
    action: 'CATEGORY_UPDATED',
    targetType: 'Category',
    targetId: category._id,
    details: { name: category.name },
    ip: req.ip,
  });

  return sendResponse(res, 200, 'Category updated.', category);
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const inUse = await Requirement.countDocuments({ category: id });
  if (inUse > 0) {
    // Soft deactivate if used in requirements
    const cat = await Category.findByIdAndUpdate(id, { isActive: false }, { new: true });
    if (!cat) throw new ApiError(404, 'Category not found.');
    return sendResponse(res, 200, 'Category deactivated (has linked auctions).', cat);
  }

  const deleted = await Category.findByIdAndDelete(id);
  if (!deleted) throw new ApiError(404, 'Category not found.');
  return sendResponse(res, 200, 'Category deleted.', null);
});
