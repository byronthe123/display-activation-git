import { db } from "../db";
import { utils } from "../utils";

test('updateDisplay', async () => {
    const settings = {
        "unit": "CEWR1",
        "name": "b4",
        "display": "{\"id\":\"queue\",\"name\":\"Queue\"}"
    }

    settings.display = JSON.parse(settings.display);

    const result = await db.raw(
        `EXEC sp_UpdateDisplay 
                @DeviceId = ?, 
                @UserId = ?, 
                @Settings = ?,
                @UpdatedAt = ?`,
        ['atv-1751390727697-mpv90jytt', 'test', JSON.stringify(settings), new Date()]
    );

    console.log(result);
    expect(result).toBeTruthy();
})

