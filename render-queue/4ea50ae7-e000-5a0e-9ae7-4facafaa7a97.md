# A Gyroscope Gives a Machining Robot a Direction to Check

**Route:** Today in Robotics History · English (en-us)
**Original date:** 1985-12-31
Primary: https://patents.google.com/patent/US4562391A/en

## Spoken script

December thirty-first, nineteen eighty-five. This is Robot Radio. A robot can bring a tool to the right place and still point it in the wrong direction. That distinction is the subject of a United States patent published today. The inventor is Kiyoshi Inoue. He describes putting a gyroscope on a moving part of a robot to give the machine a way to check where the tool is pointing after the arm has moved.

Picture a long arm made of several short links. Its controller can give a command to each joint and use the resulting movements to bring the end of the arm to a target. But the links can flex, the joints can come up slightly short of their commanded angles, and those small differences can add up. Inoue points out that the error is not always just a matter of where the tip ends up. A correction that brings the tip into position does not necessarily bring the tool into alignment. Think of holding a pencil with its point on a dot. You can keep that point on the dot while tilting the pencil. The point stays put. The direction changes.

The example in the patent is electrical discharge machining. In this kind of machine, an electrode removes material from a conductive workpiece by electrical discharge across a small gap. It matters where the electrode goes. It also matters which way it faces as it approaches the work. Inoue is not proposing a different way to remove material. The proposal is about getting the electrode into the intended position and orientation before it does that job.

The gyroscope provides a direction the machine can compare against the motion of its own arm. The gyro travels with the part that is being checked, but the axis of its spinning rotor serves as the reference. The patent gives vertical as one example of a direction that could be set. If the part rotates away from that direction, sensors can pick up the difference between the part and the gyro's axis. A controller can then use that difference to adjust how the joints move. The useful distinction is not that the gyro tells the robot the location of everything around it. It supplies a reference for which way a moving part is pointing.

Inoue also describes another kind of check. A fixture on the workpiece side has pins. A matching fixture on the electrode side has holes. If those fit together as intended, the arrangement gives a check on the alignment of the electrode relative to the piece itself. Those two checks have different jobs. The gyro provides a reference direction for the moving member. The fixture relates the tool to this particular workpiece. The design also describes brakes that hold the arm joints after positioning and before machining. Holding a position is a separate part of the job from finding it.

The grant tells us what Inoue proposes and how those pieces could work together. It does not tell us how much error a factory would see with this system or how it compares with competing machines on a production line. What it makes clear is the problem any precise robot has to solve. Getting somewhere and facing the right way are not the same movement, even when one tool has to do both. That's Today in Robotics History.
