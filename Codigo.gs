function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('BePresent')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}


