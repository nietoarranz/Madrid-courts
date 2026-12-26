const gallerySettings = catalog.load()
window.pistasGalleryPhotos = catalog.records(gallerySettings)
  .filter(record => !record.hidden).map(record => record.data)
window.pistasGalleryAttributes = photo => catalog.attributes(photo, gallerySettings)

if (typeof cropFrames !== 'undefined') window.pistasCropFrames = cropFrames
