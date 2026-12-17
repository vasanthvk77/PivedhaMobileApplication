import { AppRegistry } from 'react-native';
import App from '../App';

AppRegistry.registerComponent('PiVedha', () => App);
AppRegistry.runApplication('PiVedha', { rootTag: document.getElementById('root') });

// sections listed in src/protect.ts: no copying, dragging or right-click menu
for (const name of ['copy', 'cut', 'contextmenu', 'dragstart']) {
  document.addEventListener(name, e => {
    const typing = (e.target as HTMLElement)?.matches?.('input, textarea');
    if (document.body.hasAttribute('data-protected') && !typing) e.preventDefault();
  });
}
