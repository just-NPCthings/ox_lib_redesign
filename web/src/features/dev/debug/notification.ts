import { NotificationProps } from '../../../typings';
import { debugData } from '../../../utils/debugData';

export const debugCustomNotification = () => {
  debugData<NotificationProps>([
    {
      action: 'notify',
      data: {
        title: 'Success',
        description: 'Notification description',
        type: 'success',
        id: 'pogchamp',
        duration: 20000,
        style: {
          '.description': {
            color: 'red',
          },
        },
      },
    },
  ]);
  debugData<NotificationProps>([
    {
      action: 'notify',
      data: {
        title: 'Error',
        description: 'Notification description',
        type: 'error',
      },
    },
  ]);
  debugData<NotificationProps>([
    {
      action: 'notify',
      data: {
        title: 'Custom icon success',
        description: 'Notification description',
        type: 'success',
        icon: 'microchip',
        showDuration: false,
      },
    },
  ]);
};

// Fires one of each type back-to-back so the accent-bar color, gradient icon
// badge, and per-type chime can all be compared in one go.
export const debugNotificationShowcase = () => {
  debugData<NotificationProps>([
    { action: 'notify', data: { title: 'Success', description: 'Vehicle repaired successfully.', type: 'success' } },
  ], 200);
  debugData<NotificationProps>([
    { action: 'notify', data: { title: 'Error', description: 'You do not have permission to do that.', type: 'error' } },
  ], 900);
  debugData<NotificationProps>([
    { action: 'notify', data: { title: 'Warning', description: 'Your fuel is running low.', type: 'warning' } },
  ], 1600);
  debugData<NotificationProps>([
    { action: 'notify', data: { title: 'Info', description: 'Backup arriving in 2 minutes.', type: 'info' } },
  ], 2300);
};
