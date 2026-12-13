import 'dart:math';

import 'package:flutter/material.dart';
import 'package:android_alarm_manager_plus/android_alarm_manager_plus.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

/// ---------------------------------------------------------------------------
/// App "Hora de tomar agua" 💧
/// Cada 2 horas lanza una notificación local con un apodo aleatorio.
/// Funciona con el teléfono bloqueado y SIN internet.
/// ---------------------------------------------------------------------------

// ID fijo de la alarma periódica.
const int kAlarmId = 42;

// Más de 110 apodos de comida y postres. Puedes añadir o quitar los que quieras.
const List<String> kApodos = [
  'cupcake', 'pastelito', 'mayonesa', 'pan con mermelada', 'pizza',
  'donut', 'brownie', 'galleta', 'magdalena', 'croissant',
  'churro', 'flan', 'gelatina', 'helado', 'paleta',
  'chocolatina', 'bombón', 'caramelo', 'malvavisco', 'algodón de azúcar',
  'tarta de queso', 'tiramisú', 'macarrón', 'profiterol', 'éclair',
  'waffle', 'panqueque', 'tostada francesa', 'cinnamon roll', 'strudel',
  'empanada', 'taco', 'quesadilla', 'burrito', 'nacho',
  'hamburguesa', 'hot dog', 'papa frita', 'aro de cebolla', 'pretzel',
  'palomita', 'nugget', 'sushi', 'ramen', 'dumpling',
  'spaghetti', 'lasaña', 'ravioli', 'ñoqui', 'canelón',
  'arroz con leche', 'natilla', 'crema catalana', 'pudín', 'merengue',
  'bizcocho', 'ponqué', 'rollo de canela', 'palmerita', 'oreja',
  'alfajor', 'turrón', 'mazapán', 'polvorón', 'roscón',
  'empanadita', 'pan de yuca', 'arepa', 'buñuelo', 'tequeño',
  'croqueta', 'samosa', 'spring roll', 'gyoza', 'bao',
  'cheesecake', 'mousse', 'parfait', 'banana split', 'milkshake',
  'frappé', 'smoothie', 'batido', 'granizado', 'raspado',
  'gomita', 'chicle', 'toffee', 'fudge', 'praliné',
  'trufa', 'ganache', 'crepe', 'blini', 'scone',
  'muffin', 'bagel', 'focaccia', 'baguette', 'ciabatta',
  'pan dulce', 'concha', 'oreja de elefante', 'cuernito', 'mantecada',
  'gofre', 'tarta', 'pay', 'quiche', 'strüdel',
  'panettone', 'stollen', 'lebkuchen', 'macaron', 'canutillo',
  'melindro', 'suspiro', 'beso de novia', 'nube', 'dulce de leche',
];

final FlutterLocalNotificationsPlugin _notifications =
    FlutterLocalNotificationsPlugin();

const AndroidNotificationChannel _channel = AndroidNotificationChannel(
  'agua_channel',
  'Recordatorios de agua',
  description: 'Te recuerda tomar agua cada 2 horas',
  importance: Importance.high,
);

/// Inicializa el plugin de notificaciones (se usa tanto en la app como en el
/// isolate de la alarma, por eso está separado).
Future<void> _initNotifications() async {
  const AndroidInitializationSettings androidInit =
      AndroidInitializationSettings('@mipmap/ic_launcher');
  const InitializationSettings settings =
      InitializationSettings(android: androidInit);
  await _notifications.initialize(settings);

  await _notifications
      .resolvePlatformSpecificImplementation<
          AndroidFlutterLocalNotificationsPlugin>()
      ?.createNotificationChannel(_channel);
}

/// Esta función se ejecuta en segundo plano cada 2 horas, aunque la app
/// esté cerrada o el teléfono bloqueado. Debe ser de nivel superior y llevar
/// la anotación vm:entry-point.
@pragma('vm:entry-point')
Future<void> alarmaCallback() async {
  await _initNotifications();

  final apodo = kApodos[Random().nextInt(kApodos.length)];

  const AndroidNotificationDetails androidDetails = AndroidNotificationDetails(
    'agua_channel',
    'Recordatorios de agua',
    channelDescription: 'Te recuerda tomar agua cada 2 horas',
    importance: Importance.high,
    priority: Priority.high,
  );
  const NotificationDetails details =
      NotificationDetails(android: androidDetails);

  await _notifications.show(
    0,
    '💧 Es hora de tomar agua',
    'Es hora de tomar agua $apodo',
    details,
  );
}

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await _initNotifications();
  await AndroidAlarmManager.initialize();
  runApp(const AguaApp());
}

class AguaApp extends StatelessWidget {
  const AguaApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Hora de tomar agua',
      theme: ThemeData(
        colorSchemeSeed: const Color(0xFF2196F3),
        useMaterial3: true,
      ),
      home: const HomePage(),
    );
  }
}

class HomePage extends StatefulWidget {
  const HomePage({super.key});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  bool _activa = false;

  @override
  void initState() {
    super.initState();
    _pedirPermisosYActivar();
  }

  /// Pide permiso de notificaciones (Android 13+) y de alarmas exactas,
  /// y deja programada la alarma cada 2 horas.
  Future<void> _pedirPermisosYActivar() async {
    final android = _notifications.resolvePlatformSpecificImplementation<
        AndroidFlutterLocalNotificationsPlugin>();
    await android?.requestNotificationsPermission();
    await android?.requestExactAlarmsPermission();

    await AndroidAlarmManager.periodic(
      const Duration(hours: 2),
      kAlarmId,
      alarmaCallback,
      wakeup: true, // despierta el dispositivo aunque esté en reposo
      rescheduleOnReboot: true, // se vuelve a programar tras reiniciar
      exact: true,
      allowWhileIdle: true,
    );

    if (mounted) setState(() => _activa = true);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Text('💧', style: TextStyle(fontSize: 96)),
              const SizedBox(height: 24),
              const Text(
                'Hora de tomar agua',
                style: TextStyle(fontSize: 26, fontWeight: FontWeight.bold),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 16),
              Text(
                _activa
                    ? '¡Listo! Cada 2 horas recibirás una notificación.\n'
                        'Ya puedes cerrar la app.'
                    : 'Configurando recordatorios…',
                style: const TextStyle(fontSize: 16, color: Colors.black54),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 32),
              OutlinedButton.icon(
                onPressed: alarmaCallback,
                icon: const Icon(Icons.notifications_active),
                label: const Text('Probar notificación ahora'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
