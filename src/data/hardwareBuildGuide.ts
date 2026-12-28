import step1Img from '../assets/images/hw_step1_parts_kit_1798083547054.jpg';
import step2Img from '../assets/images/hw_step2_button_wiring_1798083549619.jpg';
import step3Img from '../assets/images/hw_step3_touch_stylus_1798083545110.jpg';
import step4Img from '../assets/images/hw_step4_usb_flash_1798083549696.jpg';
import step5Img from '../assets/images/hw_step5_wifi_bridge_1798083547182.jpg';
import step6Img from '../assets/images/hw_step6_complete_station_1798083549772.jpg';

export interface HardwareBomItem {
  item: string;
  qty: string;
  spec: string;
  approxCost: string;
  required: boolean;
}

export interface HardwareWiringRow {
  component: string;
  componentPin: string;
  esp32Pin: string;
  wireColor: string;
  purpose: string;
}

export interface HardwareBuildStep {
  number: number;
  title: string;
  durationLabel: string;
  slideDurationSec: number;
  summary: string;
  narration: string;
  checklist: string[];
  callout: string;
  image: string;
  imageAlt: string;
}

export const HARDWARE_BOM_ITEMS: HardwareBomItem[] = [
  {
    item: 'ESP32 DevKit V1 (30-pin)',
    qty: '1',
    spec: 'USB-C or Micro-USB, Wi-Fi & Bluetooth',
    approxCost: '$6 – $10',
    required: true,
  },
  {
    item: 'Solderless Breadboard',
    qty: '1',
    spec: '400-point half-size board',
    approxCost: '$3 – $5',
    required: true,
  },
  {
    item: 'Tactile Push Buttons',
    qty: '4',
    spec: '6×6mm or 12×12mm momentary switch',
    approxCost: '$2 – $4',
    required: true,
  },
  {
    item: 'Status LED (5mm)',
    qty: '1',
    spec: 'Green, warm yellow, or RGB common-cathode',
    approxCost: '$1',
    required: true,
  },
  {
    item: '220 Ω Resistor',
    qty: '1',
    spec: '1/4 W axial resistor (protects LED)',
    approxCost: '$0.50',
    required: true,
  },
  {
    item: 'Jumper Wires (Male-Male)',
    qty: '10+',
    spec: 'Color-coded Dupont cables (10–15 cm)',
    approxCost: '$2 – $3',
    required: true,
  },
  {
    item: 'USB Data Cable',
    qty: '1',
    spec: 'Data-capable cable (not charge-only)',
    approxCost: '$4',
    required: true,
  },
  {
    item: 'Drawing Tablet + Stylus',
    qty: '1',
    spec: 'Wacom, Huion, XP-Pen, or iPad Pencil',
    approxCost: '$25 – $60',
    required: false,
  },
  {
    item: 'Enclosure Box (3D-printed or wood)',
    qty: '1',
    spec: 'Approx. 150 × 100 × 45 mm with 4 holes',
    approxCost: '$5 – $12',
    required: false,
  },
];

export const HARDWARE_WIRING_TABLE: HardwareWiringRow[] = [
  {
    component: 'Check Work Button',
    componentPin: 'Leg 1 / Leg 2',
    esp32Pin: 'GPIO 4 / GND',
    wireColor: 'Green + Black',
    purpose: 'Submits chalkboard drawing for AI review',
  },
  {
    component: 'Clear Slate Button',
    componentPin: 'Leg 1 / Leg 2',
    esp32Pin: 'GPIO 5 / GND',
    wireColor: 'Red + Black',
    purpose: 'Clears the chalkboard canvas immediately',
  },
  {
    component: 'Undo Stroke Button',
    componentPin: 'Leg 1 / Leg 2',
    esp32Pin: 'GPIO 18 / GND',
    wireColor: 'Yellow + Black',
    purpose: 'Removes the most recent chalk stroke',
  },
  {
    component: 'Next Question Button',
    componentPin: 'Leg 1 / Leg 2',
    esp32Pin: 'GPIO 19 / GND',
    wireColor: 'Blue + Black',
    purpose: 'Loads and solves the next drill or sheet question',
  },
  {
    component: 'Feedback Status LED',
    componentPin: 'Long leg (+) via 220Ω',
    esp32Pin: 'GPIO 2',
    wireColor: 'Amber + Resistor',
    purpose: 'Pulses when AI scores or sends feedback',
  },
  {
    component: 'Feedback Status LED',
    componentPin: 'Short leg (−)',
    esp32Pin: 'GND',
    wireColor: 'Black',
    purpose: 'Common ground return path',
  },
];

export const HARDWARE_BUILD_STEPS: HardwareBuildStep[] = [
  {
    number: 1,
    title: 'Gather Parts & Prepare Your Desk',
    durationLabel: '0:00 – 0:08',
    slideDurationSec: 8,
    summary:
      'Lay out your ESP32 board, breadboard, four tactile push buttons, status LED, 220 ohm resistor, Dupont jumper wires, and a data-capable USB cable.',
    narration:
      'Step 1: Gather your parts. Place an ESP32 development board, a 400-point breadboard, four push buttons, one status LED with a 220 ohm resistor, and a data-capable USB cable on a clean desk. Total build cost is under twenty dollars.',
    checklist: [
      'Verify the USB cable supports data transfer (not charge-only).',
      'Group black wires for Ground (GND) and colored wires for button signals.',
      'Optional: keep a USB drawing tablet and stylus ready for handwriting input.',
    ],
    callout: 'GPIO pins use internal pull-up resistors, so no extra button resistors are needed.',
    image: step1Img,
    imageAlt: 'Overhead flat-lay of ESP32 kit, breadboard, buttons, LED, resistors, wires, and USB cable',
  },
  {
    number: 2,
    title: 'Wire Buttons & Status LED on Breadboard',
    durationLabel: '0:08 – 0:18',
    slideDurationSec: 10,
    summary:
      'Seat the ESP32 across the breadboard center trench. Wire Check to GPIO 4, Clear to GPIO 5, Undo to GPIO 18, Next to GPIO 19, and all button return legs to GND. Connect the LED long leg to GPIO 2 through the 220 ohm resistor.',
    narration:
      'Step 2: Wire the breadboard. Press the ESP32 across the center gap. Wire the four buttons between GND and GPIOs 4, 5, 18, and 19 for Check, Clear, Undo, and Next. Connect the LED long leg through the 220 ohm resistor to GPIO 2, and its short leg to ground.',
    checklist: [
      'Connect one ESP32 GND pin to the breadboard blue negative rail.',
      'Wire buttons: Check -> GPIO 4, Clear -> GPIO 5, Undo -> GPIO 18, Next -> GPIO 19.',
      'Connect LED anode (long leg) -> 220Ω resistor -> GPIO 2; cathode (short leg) -> GND.',
    ],
    callout: 'Double-check LED polarity: the flat edge on the plastic rim is always the short negative leg.',
    image: step2Img,
    imageAlt: 'Close-up of ESP32 wired on a breadboard with color-coded jumper wires to four push buttons and an LED',
  },
  {
    number: 3,
    title: 'Add a Drawing Tablet or Stylus',
    durationLabel: '0:18 – 0:26',
    slideDurationSec: 8,
    summary:
      'Plug in a Wacom, Huion, or XP-Pen tablet—or use an Apple Pencil or Surface Pen directly. Modern browsers pass live pressure and tilt straight to the chalkboard canvas.',
    narration:
      'Step 3: Connect your writing input. Plug in a USB drawing tablet or pair a Bluetooth stylus. The chalkboard automatically detects pen pressure and tilt. Open the Stylus tab inside Connect Hardware to verify live pressure readings.',
    checklist: [
      'Connect your tablet via USB or Bluetooth to the same computer running Slate.',
      'Open Connect Hardware -> Stylus / Tablet and draw on the test pad.',
      'Confirm Input Type reads "pen" and Pressure changes smoothly as you press.',
    ],
    callout: 'Optional DIY touchpads can stream raw coordinates using {"type":"point","x":120,"y":240,"penDown":true}.',
    image: step3Img,
    imageAlt: 'Drawing tablet and pressure-sensitive stylus next to a compact ESP32 controller box',
  },
  {
    number: 4,
    title: 'Upload Firmware via Arduino IDE',
    durationLabel: '0:26 – 0:36',
    slideDurationSec: 10,
    summary:
      'Open Arduino IDE, select your ESP32 board and COM/USB port, paste the Slate firmware sketch, and click Upload. Set the baud rate to 115200.',
    narration:
      'Step 4: Flash the firmware. Plug the ESP32 into your laptop, open Arduino IDE, choose your ESP32 board and serial port, paste the Slate starter sketch, and click Upload. When complete, open Serial Monitor at 115200 baud to see the hello message.',
    checklist: [
      'Install the "esp32 by Espressif Systems" board package in Arduino IDE.',
      'Paste the full 4-button sketch from the Code tab into a new Arduino project.',
      'Click Upload, then verify pressing each button prints JSON lines at 115200 baud.',
    ],
    callout: 'Close Arduino Serial Monitor before connecting in the browser—only one program can own the port.',
    image: step4Img,
    imageAlt: 'Laptop connected via USB-C cable to an ESP32 breadboard with a glowing blue LED',
  },
  {
    number: 5,
    title: 'Pair Over USB Serial or Wi-Fi Relay',
    durationLabel: '0:36 – 0:46',
    slideDurationSec: 10,
    summary:
      'Use Chrome or Edge for direct USB Serial pairing, or copy the built-in WebSocket Relay URL for wireless ESP32 and Raspberry Pi setups over Wi-Fi.',
    narration:
      'Step 5: Connect to the chalkboard app. Open Options, then Connect Hardware. For wired builds, click Select USB Port and choose your ESP32 at 115200 baud. For wireless setups or Raspberry Pi, copy the Relay URL and connect with our Python bridge script.',
    checklist: [
      'Wired USB: click Select USB Port (Chrome/Edge desktop in its own tab).',
      'Wireless Wi-Fi: copy your Relay Channel URL and run the Python bridge or ESP32 WebSocket client.',
      'Enable "Sync Grades & Feedback" so the status LED pulses after AI grading.',
    ],
    callout: 'Use the Calibration tab if connecting an XY plotter (GRBL) or custom coordinate pad.',
    image: step5Img,
    imageAlt: 'Isometric diagram of a Wi-Fi microcontroller and Raspberry Pi wirelessly linked to a chalkboard tablet',
  },
  {
    number: 6,
    title: 'Test, Enclose & Start Practicing',
    durationLabel: '0:46 – 0:54',
    slideDurationSec: 8,
    summary:
      'Press every hardware button, run the LED Pulse Test, mount the electronics inside a sturdy enclosure, and start solving chalkboard drills hands-on.',
    narration:
      'Step 6: Test and finish your station. Click Send LED Pulse Test to verify two-way communication. Press Check, Clear, Undo, and Next on your desk box to confirm instant response on screen. Mount the parts inside an enclosure, and your AI Slate hardware station is ready.',
    checklist: [
      'Click "Send LED Pulse Test" and verify the breadboard LED blinks.',
      'Write a math solution on the slate and press your physical Check button.',
      'Secure the ESP32 and buttons in a wooden or 3D-printed desk box with strain relief.',
    ],
    callout: 'Keep the USB port accessible through a side cutout for future firmware updates.',
    image: step6Img,
    imageAlt: 'Finished wooden and matte-black four-button controller box next to a drawing tablet and chalkboard display',
  },
];

export const FULL_ESP32_SKETCH = `// AI Slate Hardware Controller - ESP32 / Arduino (115200 baud)
// Wiring (all buttons connected between GPIO pin and GND):
//   Check = GPIO 4 | Clear = GPIO 5 | Undo = GPIO 18 | Next = GPIO 19
//   Status LED (+ via 220 ohm resistor) = GPIO 2

const int BTN_CHECK = 4;
const int BTN_CLEAR = 5;
const int BTN_UNDO  = 18;
const int BTN_NEXT  = 19;
const int LED_PIN   = 2;

unsigned long lastPress = 0;
const unsigned long DEBOUNCE_MS = 350;

void pulseLed(int count, int ms) {
  for (int i = 0; i < count; i++) {
    digitalWrite(LED_PIN, HIGH);
    delay(ms);
    digitalWrite(LED_PIN, LOW);
    delay(ms);
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(BTN_CHECK, INPUT_PULLUP);
  pinMode(BTN_CLEAR, INPUT_PULLUP);
  pinMode(BTN_UNDO,  INPUT_PULLUP);
  pinMode(BTN_NEXT,  INPUT_PULLUP);
  pinMode(LED_PIN,   OUTPUT);
  delay(200);
  Serial.println("{\\"type\\":\\"hello\\",\\"device\\":\\"Slate-ESP32-4Btn\\",\\"firmware\\":\\"1.0\\"}");
  pulseLed(2, 120);
}

void sendButton(const char* action) {
  if (millis() - lastPress < DEBOUNCE_MS) return;
  lastPress = millis();
  Serial.print("{\\"type\\":\\"button\\",\\"action\\":\\"");
  Serial.print(action);
  Serial.println("\\"}");
  pulseLed(1, 80);
}

void loop() {
  if (digitalRead(BTN_CHECK) == LOW) sendButton("check");
  if (digitalRead(BTN_CLEAR) == LOW) sendButton("clear");
  if (digitalRead(BTN_UNDO)  == LOW) sendButton("undo");
  if (digitalRead(BTN_NEXT)  == LOW) sendButton("next");

  if (Serial.available()) {
    String msg = Serial.readStringUntil('\\n');
    msg.trim();
    if (msg.indexOf("celebrate") > -1) pulseLed(3, 120);
    else if (msg.indexOf("encourage") > -1 || msg.indexOf("pulse") > -1) pulseLed(2, 180);
    else if (msg.indexOf("hint") > -1) pulseLed(1, 500);
  }
}`;

export const TROUBLESHOOTING_TIPS: { issue: string; fix: string }[] = [
  {
    issue: 'No serial port appears in Chrome/Edge',
    fix: 'Use a data-capable USB cable (not charge-only) and install CP210x or CH340 USB drivers if needed.',
  },
  {
    issue: 'Port is busy or connection fails',
    fix: 'Close Arduino IDE Serial Monitor or any other tab holding the COM/tty port before clicking Select USB Port.',
  },
  {
    issue: 'Web Serial or Bluetooth button is disabled',
    fix: 'Open the app in Chrome or Edge on desktop in a standalone tab (embedded frames can restrict USB/BLE).',
  },
  {
    issue: 'Button fires twice per press',
    fix: 'Increase DEBOUNCE_MS from 350 to 500 in the sketch, and verify solid breadboard seating on GND.',
  },
  {
    issue: 'LED does not light up during test',
    fix: 'Flip the LED (long leg toward resistor/GPIO 2, short leg toward GND) and check the 220 ohm resistor connection.',
  },
  {
    issue: 'Wi-Fi relay script connects but slate does not respond',
    fix: 'Confirm the Relay Channel string matches exactly on both the Python/ESP32 client and Connect Hardware modal.',
  },
];
