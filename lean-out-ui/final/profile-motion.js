// The workspace can rebuild the avatar, so listen on the document once per visit.
document.addEventListener('animationstart', function firstWorkingTurn(event) {
  if (event.animationName !== 'owl-motion' || !event.target.matches('#chief-profile .pet-head')) return;
  document.removeEventListener('animationstart', firstWorkingTurn);
  const owl = event.target;
  const turn = owl.animate(
    [{rotate:'0deg'}, {rotate:'15deg'}, {rotate:'0deg'}],
    {duration: 1600, easing:'ease-in-out', id:'owl-turn'}
  );
  const stop = () => turn.cancel();
  owl.addEventListener('animationcancel', stop, {once:true});
  turn.finished.catch(() => {}).finally(() => owl.removeEventListener('animationcancel', stop));
});
