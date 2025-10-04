import * as THREE from 'three';

export function createRaycaster(camera: THREE.PerspectiveCamera, scene: THREE.Scene, event: MouseEvent, renderer: THREE.WebGLRenderer): THREE.Intersection[] {
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const rect = renderer.domElement.getBoundingClientRect();
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  return raycaster.intersectObjects(scene.children, true);
}
