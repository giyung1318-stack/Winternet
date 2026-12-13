(() => {
  const actions = document.querySelector('.detail-actions');
  const leave = document.createElement('button');
  leave.id = 'leaveRoom';
  leave.className = 'room-leave-action';
  leave.textContent = '대화방 나가기';
  leave.hidden = true;
  const remove = document.createElement('button');
  remove.id = 'deleteRoom';
  remove.className = 'danger-button room-delete-action';
  remove.textContent = '대화방 삭제';
  remove.hidden = true;
  actions.append(leave, remove);

  async function syncActions() {
    const roomId = active;
    if (!me || !roomId) {
      leave.hidden = true;
      remove.hidden = true;
      return;
    }
    leave.hidden = false;
    const { data, error } = await db.from('win_rooms').select('created_by').eq('id', roomId).maybeSingle();
    if (active !== roomId) return;
    remove.hidden = !!error || !data || data.created_by !== me.id;
  }

  leave.addEventListener('click', async () => {
    const room = model.rooms.find(item => item.id === active);
    if (!room || !confirm(`“${room.title}” 대화방에서 나갈까요?`)) return;
    const id = room.id;
    const { error } = await db.from('win_room_members').delete().eq('room_id', id).eq('user_id', me.id);
    if (error) return toast('방 나가기 실패: ' + error.message);
    if (roomChannel) await db.removeChannel(roomChannel);
    roomChannel = null;
    model.rooms = model.rooms.filter(item => item.id !== id);
    active = null;
    save();
    renderAll();
    showEmpty('대화방에서 나왔어요', '친구 목록에서 다시 대화를 시작할 수 있어요.');
    syncActions();
  });

  remove.addEventListener('click', async () => {
    const room = model.rooms.find(item => item.id === active);
    if (!room || !confirm(`“${room.title}” 방을 삭제할까요? 모든 참여자의 방 목록에서 제거됩니다.`)) return;
    const id = room.id;
    const { data, error } = await db.from('win_rooms').delete().eq('id', id).eq('created_by', me.id).select('id').maybeSingle();
    if (error || !data) return toast('방 삭제 실패: ' + (error?.message || '방을 만든 사람만 삭제할 수 있어요.'));
    if (systemChannel) {
      try {
        const status = await systemChannel.send({ type: 'broadcast', event: 'room_deleted', payload: { roomId: id, deletedBy: me.id } });
        if (status !== 'ok') console.warn('Could not notify other room participants about deletion:', status);
      } catch (broadcastError) {
        console.warn('Could not notify other room participants about deletion:', broadcastError);
      }
    }
    if (roomChannel) await db.removeChannel(roomChannel);
    roomChannel = null;
    model.rooms = model.rooms.filter(item => item.id !== id);
    delete model.messages[id];
    active = null;
    save();
    renderAll();
    showEmpty('대화방을 삭제했어요', '방이 친구 목록에서 제거됐습니다.');
    syncActions();
  });

  new MutationObserver(syncActions).observe(document.querySelector('#crumbName'), { childList: true, characterData: true, subtree: true });
  syncActions();
})();

