import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { colors, Screen, Title } from '../ui';

const GROUPS = [
  ['Nhật ký & kiểm kê', [['🔧', 'Sửa chữa nhà', '/list/repair'], ['📦', 'Đồ dùng trong nhà', '/list/inventory'], ['🚨', 'Thông tin khẩn cấp', '/list/emergency']]],
  ['Điện, nước & chi phí', [['⚡', 'Chỉ số điện', '/meter/electricity'], ['💧', 'Chỉ số nước', '/meter/water'], ['🔌', 'Điện năng thiết bị', '/calc/energy'], ['📊', 'Lịch sử chi phí', '/history']]],
  ['Công cụ sửa nhà', [['📐', 'Phòng & vật liệu', '/calc/room'], ['🎨', 'Tính sơn', '/calc/paint'], ['🧱', 'Tính gạch', '/calc/tile'], ['🛋️', 'Đồ nội thất vừa chỗ?', '/calc/fit']]],
  ['Cài đặt', [['⚙️', 'Giá & sao lưu', '/settings']]],
];

export default function Home() {
  return (
    <Screen>
      {GROUPS.map(([group, items]) => (
        <View key={group} style={{ gap: 8 }}>
          <Title>{group}</Title>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {items.map(([icon, label, href]) => (
              <Pressable key={href} accessibilityRole="button" onPress={() => router.push(href)} style={({ pressed }) => ({ width: '47%', flexGrow: 1, backgroundColor: colors.card, borderRadius: 12, padding: 16, gap: 6, opacity: pressed ? 0.6 : 1 })}>
                <Text style={{ fontSize: 28 }}>{icon}</Text>
                <Text style={{ color: colors.text, fontWeight: '600' }}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </Screen>
  );
}
