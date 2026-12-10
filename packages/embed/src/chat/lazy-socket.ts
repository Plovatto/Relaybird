import type { VisitorSocket, VisitorSocketOptions } from './visitor-socket';

export type SocketConnector = (options: VisitorSocketOptions) => Promise<VisitorSocket>;

export const connectLazily: SocketConnector = async (options) => {
  const { connectVisitorSocket } = await import('./visitor-socket');
  return connectVisitorSocket(options);
};
