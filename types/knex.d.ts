// types/knex.d.ts
import { ActivationCodes, CargoSpectreScanner, DeviceActivations, Printer, TransferCargo, TransferTruck } from ".";

declare module 'knex/types/tables' {
    interface Tables {
        Printer: Printer;
        CargoSpectreScanner: CargoSpectreScanner;
        TransferTruck: TransferTruck;
        TransferCargo: TransferCargo;
        'device_activations': DeviceActivations;
        'activation_codes': ActivationCodes;
    }
}