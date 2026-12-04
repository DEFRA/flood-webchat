export const containsHtml = text => {
  // Template contents are inert: scripts, event handlers and resources are not activated.
  const template = document.createElement('template')
  template.innerHTML = text
  return template.content.querySelector('*') !== null
}
