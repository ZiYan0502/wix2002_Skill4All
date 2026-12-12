const ALLOWED_MARKS = new Set(['bold', 'italic', 'underline']);
const ALLOWED_BLOCK_TYPES = new Set(['paragraph', 'heading', 'image', 'video']);

function isHttpsUrl(value) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function validateLearningContent(content, { requireNonEmpty = false } = {}) {
  if (!content || typeof content !== 'object' || Array.isArray(content) || !Array.isArray(content.blocks)) {
    return 'content must be an object with a blocks array.';
  }
  if (Object.keys(content).some((key) => key !== 'blocks')) return 'content contains an unsupported field.';
  if (content.blocks.length > 200) return 'A learning unit cannot contain more than 200 content blocks.';
  if (requireNonEmpty && content.blocks.length === 0) return 'Add content to the learning unit before publishing.';

  let totalTextLength = 0;
  for (const [index, block] of content.blocks.entries()) {
    if (!block || typeof block !== 'object' || Array.isArray(block) || !ALLOWED_BLOCK_TYPES.has(block.type)) {
      return `Content block ${index + 1} has an unsupported type.`;
    }
    if (block.type === 'image' || block.type === 'video') {
      const allowedKeys = block.type === 'image' ? ['type', 'url', 'alt'] : ['type', 'url', 'title'];
      if (Object.keys(block).some((key) => !allowedKeys.includes(key))) {
        return `Content block ${index + 1} contains an unsupported field.`;
      }
      if (typeof block.url !== 'string' || !isHttpsUrl(block.url)) {
        return `Content block ${index + 1} must have a valid HTTPS URL.`;
      }
      if (block.type === 'image' && block.alt !== undefined && (typeof block.alt !== 'string' || block.alt.length > 500)) {
        return `Image block ${index + 1} has invalid alternative text.`;
      }
      if (block.type === 'video' && block.title !== undefined && (typeof block.title !== 'string' || block.title.length > 200)) {
        return `Video block ${index + 1} has an invalid title.`;
      }
      continue;
    }
    if (Object.keys(block).some((key) => !['type', 'level', 'children'].includes(key))) {
      return `Text block ${index + 1} contains an unsupported field.`;
    }
    if (block.type === 'heading' && ![1, 2, 3].includes(block.level)) {
      return `Heading block ${index + 1} must use level 1, 2, or 3.`;
    }
    if (!Array.isArray(block.children) || block.children.length > 100) {
      return `Text block ${index + 1} must have a children array with at most 100 items.`;
    }
    for (const child of block.children) {
      if (!child || typeof child !== 'object' || typeof child.text !== 'string') {
        return `Text block ${index + 1} contains an invalid text item.`;
      }
      if (Object.keys(child).some((key) => !['text', 'marks'].includes(key))) {
        return `Text block ${index + 1} contains an unsupported text format.`;
      }
      if (child.text.length > 10000) return `Text block ${index + 1} contains an item longer than 10000 characters.`;
      if (child.marks !== undefined && (!Array.isArray(child.marks) || child.marks.some((mark) => !ALLOWED_MARKS.has(mark)))) {
        return `Text block ${index + 1} contains an unsupported text format.`;
      }
      totalTextLength += child.text.length;
    }
  }
  if (totalTextLength > 100000) return 'A learning unit cannot contain more than 100000 characters of text.';
  if (requireNonEmpty && !content.blocks.some((block) =>
    block.type === 'image' || block.type === 'video' || block.children.some((child) => child.text.trim())
  )) {
    return 'Add non-empty text, an image, or a video to the learning unit before publishing.';
  }
  return null;
}

module.exports = { validateLearningContent };
