import { io, type Socket } from 'socket.io-client';
import { STAFF_NAMESPACE } from './events';

export type StaffSocket = Socket;

export function createStaffSocket(apiUrl: string): StaffSocket {
  return io(`${new URL(apiUrl).origin}${STAFF_NAMESPACE}`, {
    withCredentials: true,
    autoConnect: false,
    transports: ['websocket'],
  });
}
